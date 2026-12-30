using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Diagnostics;
using System.Threading;
using System.Linq;

// One explicitly enabled cable, one loopback-only socket, the same challenge as Wi-Fi.
sealed class UsbBridge:IDisposable {
 const string phone="tcp:38428";
 readonly string adb=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Android","Sdk","platform-tools","adb.exe");
 readonly Hub hub;
 readonly object life=new object();
 TcpListener listener;
 volatile TcpClient current;
 volatile bool running;
 string local;
 Thread thread;
 public bool Enabled { get{return running;} }
 public UsbBridge(Hub h){hub=h;}
 string Adb(string args){
  if(!File.Exists(adb))throw new IOException("Android SDK platform-tools not found.");
  var info=new ProcessStartInfo(adb,"-d reverse "+args){
   UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true
  };
  using(var proc=Process.Start(info)){
   if(!proc.WaitForExit(6000)){try{proc.Kill();}catch{}throw new IOException("USB timed out. Unlock your phone and authorize this PC.");}
   if(proc.ExitCode!=0){
    string why=proc.StandardError.ReadToEnd().Split('\n').Select(x=>x.Trim()).FirstOrDefault(x=>x!=""&&!x.StartsWith("*"));
    throw new IOException("Connect one USB phone and allow USB debugging on this PC."+(why==null?"":" ("+why+")"));
   }
   return proc.StandardOutput.ReadToEnd();
  }
 }
 public void Enable(){
  lock(life){
   if(running)return;
   listener=new TcpListener(IPAddress.Loopback,0);
   try{
    HubSockets.PreventInheritance(listener.Server);
    listener.ExclusiveAddressUse=true;
    listener.Start(1);
    local="tcp:"+((IPEndPoint)listener.LocalEndpoint).Port;
    // Replaces the mapping left on the phone if an earlier Hub was killed.
    Adb(phone+" "+local);
    running=true;
    thread=new Thread(Serve){IsBackground=true,Name="Synqo USB"};
    thread.Start();
   }catch{listener.Stop();running=false;throw;}
  }
 }
 void Serve(){
  while(running){
   try{
    using(var c=listener.AcceptTcpClient()){
     current=c;if(!running)return;
     c.NoDelay=true;c.ReceiveTimeout=5200;c.SendTimeout=100;
     using(var stream=c.GetStream()){
      hub.OpenCable(stream);
      try{
       while(running){
        int n=stream.ReadByte();if(n<4||n>160)break;
        byte[] packet=new byte[n];int used=0;
        while(used<n){int m=stream.Read(packet,used,n-used);if(m==0)throw new EndOfStreamException();used+=m;}
        hub.CablePacket(packet);
        if(packet[3]==7)break;
       }
      }finally{hub.CloseCable();}
     }
    }
   }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}
   finally{current=null;}
  }
 }
 public void Dispose(){
  lock(life){
   if(!running)return;
   running=false;listener.Stop();var c=current;if(c!=null)c.Close();thread.Join();
   try{
    if(Adb("--list").Split('\n').Any(line=>line.Trim().EndsWith(" "+phone+" "+local,StringComparison.Ordinal)))Adb("--remove "+phone);
   }catch(IOException){}
  }
 }
}
