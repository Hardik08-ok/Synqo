using System;
using System.Net;
using System.Net.Sockets;
using System.IO;
class PairCheck {
 static void Check(byte[] b,int kind){
  if(b.Length<4||b[0]!=83||b[1]!=81||b[2]!=1||b[3]!=kind)throw new Exception("Unexpected reply");
  if(kind==2&&b.Length!=36)throw new Exception("Incomplete challenge");
  if(kind==9&&(b.Length!=5||b[4]!=1))throw new Exception("Not locked");
 }
 static void Main(){
  foreach(var name in new[]{"\u0939\u093E\u0930\u094D\u0926\u093F\u0915","Ana_1"}){
   var raw=System.Text.Encoding.UTF8.GetBytes(name+"<>");
   if(Hub.Label(raw,0,raw.Length)!=name)throw new Exception("Name damaged");
  }
  var endpoint=new IPEndPoint(IPAddress.Parse("127.0.0.2"),Hub.Port);
  byte[] hello=new byte[20];hello[0]=83;hello[1]=81;hello[2]=1;hello[3]=1;
  var listener=new TcpListener(IPAddress.Loopback,0);listener.Start();
  try{
   using(var hub=new Hub(endpoint.Address.ToString()))
   using(var udp=new UdpClient(AddressFamily.InterNetwork))
   using(var phone=new TcpClient("127.0.0.1",((IPEndPoint)listener.LocalEndpoint).Port))
   using(var server=listener.AcceptTcpClient()){
    hub.OpenCable(server.GetStream());
    udp.Client.ReceiveTimeout=phone.ReceiveTimeout=1500;
    var response=new BinaryReader(phone.GetStream());
    for(int i=0;i<3;i++){
     int kind=i==1?9:2;
     udp.Send(hello,hello.Length,endpoint);IPEndPoint sender=null;
     Check(udp.Receive(ref sender),kind);
     hub.CablePacket(hello);Check(response.ReadBytes(response.ReadByte()),kind);
     if(i<2)hub.Toggle();
    }
    hub.CloseCable();
    hub.Error="once";
    if(!hub.Snapshot().ToString().Contains("once")||hub.Snapshot().ToString().Contains("once"))throw new Exception("Error not shown exactly once");
    Console.WriteLine("PASS names, one-time errors, Wi-Fi UDP and USB framed replies on loopback, locked room, unlock");
   }
  }finally{listener.Stop();}
 }
}
