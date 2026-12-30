using System;
using System.Runtime.InteropServices;
using System.Threading;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Collections.Generic;
using System.Linq;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Globalization;

[StructLayout(LayoutKind.Sequential,Pack=1)]
public struct Report {
 public ushort buttons;
 public byte lt,rt;
 public short lx,ly,rx,ry;
 public static Report Read(byte[] b){
  return new Report{buttons=(ushort)(BitConverter.ToUInt16(b,8)&0xf3ff),lt=b[10],rt=b[11],lx=BitConverter.ToInt16(b,12),ly=BitConverter.ToInt16(b,14),rx=BitConverter.ToInt16(b,16),ry=BitConverter.ToInt16(b,18)};
 }
}
class Bus:IDisposable {
 const string dll="ViGEmClient.dll";
 [DllImport(dll)] static extern IntPtr vigem_alloc();
 [DllImport(dll)] static extern uint vigem_connect(IntPtr c);
 [DllImport(dll)] static extern void vigem_disconnect(IntPtr c);
 [DllImport(dll)] static extern void vigem_free(IntPtr c);
 [DllImport(dll)] static extern IntPtr vigem_target_x360_alloc();
 [DllImport(dll)] static extern uint vigem_target_add(IntPtr c,IntPtr t);
 [StructLayout(LayoutKind.Sequential)] struct State {public uint packet;public Report report;}
 [DllImport("xinput1_4.dll")] static extern uint XInputGetState(int index,out State state);
 [DllImport(dll)] static extern uint vigem_target_x360_update(IntPtr c,IntPtr t,Report r);
 [DllImport(dll)] static extern uint vigem_target_remove(IntPtr c,IntPtr t);
 [DllImport(dll)] static extern void vigem_target_free(IntPtr t);
 IntPtr c;
 static void Check(uint result){if(result!=0x20000000)throw new InvalidOperationException("Virtual Xbox controller error "+result.ToString("X8")+". Check ViGEmBus and restart Synqo.");}
 public Bus(){c=vigem_alloc();if(c==IntPtr.Zero)throw new Exception("ViGEm allocation failed.");Check(vigem_connect(c));}
 IntPtr Attach(){
  var t=vigem_target_x360_alloc(); if(t==IntPtr.Zero)throw new InvalidOperationException("No free controllers.");
  try{Check(vigem_target_add(c,t));return t;}catch{vigem_target_free(t);throw;}
 }
 static int Occupied(){
  int mask=0;State state;
  try{for(int i=0;i<4;i++)if(XInputGetState(i,out state)==0)mask|=1<<i;}catch(DllNotFoundException){}
  return mask;
 }
 // The driver can report index 0 for every controller. Watch for the slot that games see appear.
 // Zero means unknown. This usually takes 15 ms and other players wait for it.
 static int WaitForSlot(int before){
  for(int n=0;n<10;n++){
   int added=Occupied()&~before;
   for(int i=0;i<4;i++)if((added&1<<i)!=0)return i+1;
   Thread.Sleep(10);
  }
  return 0;
 }
 public IntPtr Add(out int slot){
  int before=Occupied();
  IntPtr primary=Attach(),alternate=IntPtr.Zero;
  slot=WaitForSlot(before);
  try{
   before=Occupied();
   for(int i=0;i<slot-1;i++){
    if((before&1<<i)!=0)continue;
    // Windows may remember the previous slot for the same USB instance.
    // Keep that target alive until a distinct instance confirms a better slot.
    alternate=Attach();
    int other=WaitForSlot(before);
    if(other>0 && other<slot){
     IntPtr old=primary;primary=alternate;alternate=old;slot=other;
    }
    break;
   }
  }catch(InvalidOperationException){}
  finally{if(alternate!=IntPtr.Zero)Remove(alternate);}
  // New controllers start with drifting sticks and the driver skips an unchanged neutral report.
  vigem_target_x360_update(c,primary,new Report{lx=1});vigem_target_x360_update(c,primary,new Report());
  return primary;
 }
 public void Update(IntPtr t,Report r){Check(vigem_target_x360_update(c,t,r));}
 public void Remove(IntPtr t){vigem_target_x360_update(c,t,new Report());vigem_target_remove(c,t);vigem_target_free(t);}
 public void Dispose(){if(c!=IntPtr.Zero){vigem_disconnect(c);vigem_free(c);c=IntPtr.Zero;}}
}
// ADB can start a long-lived server while WebView2 and the Hub are running.
// Do not let child processes retain Synqo's sockets after the Hub exits.
static class HubSockets {
 const uint Inherit=1;
 [DllImport("kernel32.dll",SetLastError=true)]
 static extern bool SetHandleInformation(IntPtr handle,uint mask,uint flags);
 public static void PreventInheritance(Socket socket){
  if(!SetHandleInformation(socket.Handle,Inherit,0))
   throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
 }
}
class Hub:IDisposable {
 public const int Port=38427;
 class Peer {
  public IPEndPoint ep; public byte[] key; public string name,device;
  public IntPtr target; public long seen; public int seq,ms=-1,power=-1,xbox;
  public Report report; public bool neutral;
  public readonly List<Report> waiting=new List<Report>(); public readonly long[] changed=new long[18];
 }
 class Challenge{public byte[] challenge;public long expires;}
 // TCP uses a private sentinel endpoint that cannot be a UDP source.
 readonly IPEndPoint cableEp=new IPEndPoint(IPAddress.Loopback,0);
 NetworkStream cable;
 public void OpenCable(NetworkStream s){lock(gate)cable=s;}
 public void CablePacket(byte[] packet){lock(gate){if(cable!=null)Handle(packet,cableEp,clock.ElapsedMilliseconds);}}
 public void CloseCable(){
  lock(gate){
   cable=null;pending.Remove(cableEp.ToString());
   int slot=Array.FindIndex(peers,p=>p!=null&&p.ep==cableEp);
   if(slot>=0)Drop(slot);
  }
 }
 readonly Peer[] peers=new Peer[4];
 readonly Dictionary<string,Challenge> pending=new Dictionary<string,Challenge>();
 readonly Dictionary<string,long> throttle=new Dictionary<string,long>();
 readonly Stopwatch clock=Stopwatch.StartNew();
 readonly RandomNumberGenerator rng=RandomNumberGenerator.Create();
 readonly object gate=new object();
 readonly Bus bus;UdpClient udp;readonly Thread worker;
 readonly string preferred;
 volatile bool stop;
 public string Pin{get;private set;}
 public string Address{get;private set;}
 public string Error="";
 public bool Locked;
 public int Revision;
 public static bool Local(IPAddress ip){
  byte[] b=ip.GetAddressBytes();
  return b.Length==4 && (b[0]==10||b[0]==127||(b[0]==192&&b[1]==168)||(b[0]==172&&b[1]>=16&&b[1]<=31));
 }
 public static string[] Addresses(){
  var l=new List<string>();
  foreach(var n in NetworkInterface.GetAllNetworkInterfaces().Where(n=>n.OperationalStatus==OperationalStatus.Up)
   // Virtual adapters (WSL, VirtualBox) have no router, so phones cannot reach them.
   .OrderBy(n=>n.GetIPProperties().GatewayAddresses.Any(g=>Local(g.Address))?0:1)
   .ThenBy(n=>n.NetworkInterfaceType==NetworkInterfaceType.Wireless80211?0:1))
   foreach(var a in n.GetIPProperties().UnicastAddresses)
    if(Local(a.Address)&&!IPAddress.IsLoopback(a.Address))l.Add(a.Address.ToString());
  return l.Distinct().ToArray();
 }
 void BindWifi(){
  var candidate=new UdpClient(AddressFamily.InterNetwork);
  try{
   HubSockets.PreventInheritance(candidate.Client);
   candidate.ExclusiveAddressUse=true;
   candidate.Client.Bind(new IPEndPoint(IPAddress.Parse(preferred),Port));
   candidate.Client.IOControl((IOControlCode)(-1744830452),new byte[]{0,0,0,0},null);
   lock(gate){udp=candidate;Address=preferred;Revision++;}
  }catch(SocketException e){
   candidate.Close();
   if(e.SocketErrorCode!=SocketError.AddressAlreadyInUse)throw;
  }catch{candidate.Close();throw;}
 }
 public Hub(string ip){
  preferred=ip;Address="127.0.0.1";Rotate();
  bus=new Bus();
  try{BindWifi();
   worker=new Thread(Loop){IsBackground=true,Name="Synqo Input"};worker.Start();
  }catch{bus.Dispose();if(udp!=null)udp.Close();throw;}
 }
 public void Rotate(){lock(gate){byte[] b=new byte[4];rng.GetBytes(b);Pin=(100000+BitConverter.ToUInt32(b,0)%900000).ToString();pending.Clear();Revision++;}}
 public void Toggle(){lock(gate){Locked=!Locked;pending.Clear();Revision++;}}
 // Hands each error over once, so the UI does not repeat old ones.
 public object Snapshot(){
  lock(gate){string error=Error;Error="";return new {rev=Revision,locked=Locked,pin=Pin,error=error,players=peers.Select(p=>p==null?null:new {name=p.name,device=p.device,xbox=p.xbox,usb=p.ep==cableEp,ms=p.ms,power=p.power,r=p.report}).ToArray()};}
 }
 public void Drop(int i){
  lock(gate){if(i<0||i>=4||peers[i]==null)return;Peer p=peers[i];peers[i]=null;Revision++;
   Send(p.ep,8,new byte[0],p.key);bus.Remove(p.target);}
 }
 static byte[] Mac(byte[] key,byte[] b,int size){using(var h=new HMACSHA256(key))return h.ComputeHash(b,0,size);}
 static bool Valid(byte[] key,byte[] b){
  if(b.Length<20)return false;int n=b.Length-16;var digest=Mac(key,b,n);int diff=0;
  for(int i=0;i<16;i++)diff|=digest[i]^b[n+i];return diff==0;
 }
 void Send(IPEndPoint to,byte type,byte[] body,byte[] key=null){
  int n=4+body.Length;byte[] b=new byte[n+(key==null?0:16)];b[0]=83;b[1]=81;b[2]=1;b[3]=type;
  Buffer.BlockCopy(body,0,b,4,body.Length);if(key!=null)Buffer.BlockCopy(Mac(key,b,n),0,b,n,16);
  if(to==cableEp){
   if(cable==null)return;
   byte[] frame=new byte[b.Length+1];frame[0]=(byte)b.Length;
   Buffer.BlockCopy(b,0,frame,1,b.Length);
   try{cable.Write(frame,0,frame.Length);}catch(System.IO.IOException){}catch(ObjectDisposedException){}
   return;
  }
  try{udp.Send(b,b.Length,to);}catch(SocketException){}
 }
 // Vowel signs in Hindi, Tamil, Thai and similar scripts are combining marks, not letters.
 static bool Mark(char x){var c=Char.GetUnicodeCategory(x);return c==UnicodeCategory.NonSpacingMark||c==UnicodeCategory.SpacingCombiningMark;}
 internal static string Label(byte[] b,int i,int n){
  return new string(Encoding.UTF8.GetString(b,i,n).Where(x=>Char.IsLetterOrDigit(x)||Mark(x)||" ._-".Contains(x)).Take(22).ToArray()).Trim();
 }
 void Welcome(Peer p,int i){Send(p.ep,4,new byte[]{(byte)i},p.key);}
 // Buttons and both triggers as bits.
 static int Keys(Report r){return r.buttons|(r.lt>0?1<<16:0)|(r.rt>0?1<<17:0);}
 // A Wi-Fi stall can deliver a press and its release together, too fast for a game to notice.
 // Each button keeps a state for 20 ms, longer than one frame at 60 fps. Slower input is never delayed.
 void Flush(Peer p,long now){
  while(p.waiting.Count>0){
   Report next=p.waiting[0];
   int diff=Keys(p.report)^Keys(next);
   for(int i=0;i<18;i++)if((diff&1<<i)!=0&&now-p.changed[i]<20)return;
   for(int i=0;i<18;i++)if((diff&1<<i)!=0)p.changed[i]=now;
   p.waiting.RemoveAt(0);p.report=next;bus.Update(p.target,next);
  }
 }
 void Handle(byte[] b,IPEndPoint ep,long now){
  if(ep.Port==0&&ep!=cableEp)return;
  if(!Local(ep.Address)||b.Length<4||b.Length>160||b[0]!=83||b[1]!=81||b[2]!=1)return;
  int kind=b[3],slot=Array.FindIndex(peers,v=>v!=null&&v.ep.Equals(ep));
  if(slot>=0){
   var p=peers[slot];if(!Valid(p.key,b))return;
   if(kind==3&&p.seq==0){Welcome(p,slot);return;}
   if(kind==7){Drop(slot);return;}
   if(kind!=5||b.Length!=39)return;
   int seq=BitConverter.ToInt32(b,4);if(seq<=p.seq)return;
   p.seq=seq;p.seen=now;p.neutral=false;
   Report input=Report.Read(b);int n=p.waiting.Count;
   // Only the newest stick position matters between button changes. A long backlog is stale, so skip it.
   if(n>0&&Keys(p.waiting[n-1])==Keys(input))p.waiting.RemoveAt(n-1);
   else if(n>=8)p.waiting.Clear();
   p.waiting.Add(input);
   p.power=b[20]<=100?b[20]:-1;p.ms=BitConverter.ToUInt16(b,21);
   try{Flush(p,now);}catch(Exception ex){Error=ex.Message;Drop(slot);return;}
   if(seq%8==1)Send(ep,6,BitConverter.GetBytes(seq),p.key);
   return;
  }
  if(kind!=1&&kind!=3)return;
  string id=ep.ToString(),addr=ep.Address.ToString();long due;
  if(Locked){Send(ep,9,new byte[]{1});return;}
  if(throttle.TryGetValue(addr,out due)&&due>now)return;
  if(kind==1&&b.Length==20){
   if(pending.Count>=64)return;
   byte[] nonce=new byte[32];rng.GetBytes(nonce);Buffer.BlockCopy(b,4,nonce,0,16);
   pending[id]=new Challenge{challenge=nonce,expires=now+4500};Send(ep,2,nonce);return;
  }
  Challenge ch;
  if(kind!=3||b.Length<22||!pending.TryGetValue(id,out ch)||ch.expires<now)return;
  pending.Remove(id);
  var key=Mac(Encoding.ASCII.GetBytes(Pin),ch.challenge,32);
  if(!Valid(key,b)){throttle[addr]=now+1500;Send(ep,9,new byte[]{2});return;}
  slot=Array.IndexOf(peers,null);
  if(slot<0){Send(ep,9,new byte[]{3});return;}
  int len=b[4];if(len>b.Length-21)return;
  string name=Label(b,5,len),device=Label(b,5+len,b.Length-21-len);
  var peer=new Peer{key=key,ep=ep,name=name.Length>0?name:"Player "+(slot+1),device=device.Length>0?device:"Android"};
  try{peer.target=bus.Add(out peer.xbox);}catch(Exception ex){Error=ex.Message;Send(ep,9,new byte[]{4});Revision++;return;}
  peer.seen=clock.ElapsedMilliseconds;peers[slot]=peer;Revision++;Welcome(peer,slot);
 }
 void Tick(long now){
  for(int i=0;i<4;i++){
   var p=peers[i];if(p==null)continue;
   if(now-p.seen>5000){Drop(i);continue;}
   if(!p.neutral&&now-p.seen>300){p.waiting.Clear();p.report=new Report();p.neutral=true;p.ms=-1;bus.Update(p.target,p.report);}
  }
  foreach(var k in pending.Where(x=>x.Value.expires<now).Select(x=>x.Key).ToList())pending.Remove(k);
  foreach(var k in throttle.Where(x=>x.Value<now).Select(x=>x.Key).ToList())throttle.Remove(k);
 }
 void Loop(){
  IPEndPoint ep=null;long next=0,retry=2000;bool busy=false;
  while(!stop)try{
   byte[] b=null;
   if(udp==null){
    Thread.Sleep(25);
    if(clock.ElapsedMilliseconds>=retry){retry=clock.ElapsedMilliseconds+2000;BindWifi();}
   }else if(udp.Client.Poll(busy?2000:25000,SelectMode.SelectRead))b=udp.Receive(ref ep);
   lock(gate){long now=clock.ElapsedMilliseconds;if(b!=null)Handle(b,ep,now);
    busy=false;foreach(var p in peers)if(p!=null){Flush(p,now);busy|=p.waiting.Count>0;}
    if(now>=next){Tick(now);next=now+35;}}
  }catch(SocketException){Thread.Sleep(20);}catch(Exception ex){Error=ex.Message;Thread.Sleep(10);}
 }
 public void Dispose(){stop=true;worker.Join();for(int i=0;i<4;i++)Drop(i);if(udp!=null)udp.Close();bus.Dispose();rng.Dispose();}
}
