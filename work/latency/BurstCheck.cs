using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
// A simulated phone delivers presses in one burst, as after a Wi-Fi stall. Reads what a game would see.
class BurstCheck {
 [StructLayout(LayoutKind.Sequential)] struct State {public uint packet;public Report report;}
 [DllImport("xinput1_4.dll")] static extern uint XInputGetState(int index,out State state);
 [DllImport("winmm.dll")] static extern uint timeBeginPeriod(uint ms);
 const int A=4096,B=8192;
 static readonly IPEndPoint hubEp=new IPEndPoint(IPAddress.Parse("127.0.0.2"),Hub.Port);
 static readonly UdpClient udp=new UdpClient(new IPEndPoint(IPAddress.Loopback,0));
 static byte[] key;static int seq,slot;
 static byte[] Mac(byte[] k,byte[] b){using(var h=new HMACSHA256(k))return h.ComputeHash(b);}
 static void Send(byte[] b,bool sign){if(sign)b=b.Concat(Mac(key,b).Take(16)).ToArray();udp.Send(b,b.Length,hubEp);}
 static byte[] Receive(){IPEndPoint from=null;return udp.Receive(ref from);}
 static void Input(int buttons){
  var b=new byte[23];b[0]=83;b[1]=81;b[2]=1;b[3]=5;
  BitConverter.GetBytes(++seq).CopyTo(b,4);BitConverter.GetBytes((ushort)buttons).CopyTo(b,8);Send(b,true);
 }
 // Sends the states with the given spacing and returns each button state seen, with its start time.
 static List<KeyValuePair<int,long>> Play(int gap,params int[] states){
  var seen=new List<KeyValuePair<int,long>>();var clock=Stopwatch.StartNew();int last=0,sent=0;
  while(clock.ElapsedMilliseconds<250){
   while(sent<states.Length&&clock.ElapsedMilliseconds>=sent*gap)Input(states[sent++]);
   State s;if(XInputGetState(slot,out s)!=0)throw new Exception("Controller missing");
   if(s.report.buttons!=last){last=s.report.buttons;seen.Add(new KeyValuePair<int,long>(last,clock.ElapsedMilliseconds));}
   Thread.Sleep(1);
  }
  return seen;
 }
 // Every press must appear in order. Each must last at least one 60 fps frame.
 static void Expect(string name,List<KeyValuePair<int,long>> seen,params int[] presses){
  Console.WriteLine(name+": "+string.Join(" ",seen.Select(x=>x.Key.ToString("X4")+"@"+x.Value+"ms")));
  var found=new List<int>();var down=new Dictionary<int,long>();int last=0;
  foreach(var x in seen){
   foreach(int k in new[]{A,B}){
    if((x.Key&~last&k)!=0){found.Add(k);down[k]=x.Value;}
    if((last&~x.Key&k)!=0&&x.Value-down[k]<17)throw new Exception(name+": press shorter than one frame");
   }
   last=x.Key;
  }
  if(!found.SequenceEqual(presses))throw new Exception(name+": a press was lost");
 }
 static void Main(){
  timeBeginPeriod(1);udp.Client.ReceiveTimeout=3000;
  using(var hub=new Hub("127.0.0.2")){
   var hello=new byte[20];hello[0]=83;hello[1]=81;hello[2]=1;hello[3]=1;Send(hello,false);
   int before=0;State s;for(int i=0;i<4;i++)if(XInputGetState(i,out s)==0)before|=1<<i;
   key=Mac(Encoding.ASCII.GetBytes(hub.Pin),Receive().Skip(4).Take(32).ToArray());
   Send(new byte[]{83,81,1,3,1,65},true);Receive();Thread.Sleep(100);
   slot=-1;for(int i=0;i<4;i++)if((before&1<<i)==0&&XInputGetState(i,out s)==0)slot=i;
   if(slot<0)throw new Exception("No controller");
   XInputGetState(slot,out s);if(s.report.lx!=0||s.report.ly!=0||s.report.rx!=0||s.report.ry!=0)throw new Exception("Sticks drift after joining");
   var normal=Play(60,A,0);Expect("Normal tap",normal,A);
   var chord=Play(5,A,A|B);Expect("Two buttons 5 ms apart",chord,A,B);
   if(chord[1].Value-chord[0].Value>15)throw new Exception("A second button was delayed");
   Input(0);Thread.Sleep(60);
   var burst=Play(0,A,0,A,0,B,0);Expect("Burst of three taps",burst,A,A,B);
   if(burst.Last().Key!=0)throw new Exception("Button stuck");
   Console.WriteLine("PASS sticks start centred, burst taps stay visible, normal taps and chords are not delayed");
  }
 }
}
