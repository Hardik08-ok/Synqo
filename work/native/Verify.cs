using System;
using System.Runtime.InteropServices;
using System.Threading;
class Verify{
 [StructLayout(LayoutKind.Sequential,Pack=1)]public struct State{public uint num; public Report report;}
 [DllImport("xinput1_4.dll")]public static extern uint XInputGetState(int i,out State s);
 static void Main(string[] args){
  if(args.Length>0&&args[0]=="watch"){
    State s; int prev=-1;
    for(int i=0;i<1200;i++){if(XInputGetState(0,out s)==0){if(s.report.buttons!=prev||s.report.lx!=0){Console.WriteLine("{0} {1} {2} {3} {4}",s.report.buttons,s.report.lx,s.report.ly,s.report.rx,s.report.rt);prev=s.report.buttons;}}Thread.Sleep(10);}return;
  }
  using(var bus=new Bus()){
   var targets=new IntPtr[4];var slots=new int[4];State s;
   try{
    for(int i=0;i<4;i++){targets[i]=bus.Add(out slots[i]);Thread.Sleep(200);bus.Update(targets[i],new Report{lx=(short)(12000+i),ry=-3210,rt=240,buttons=(ushort)(4096<<i)});}
    Thread.Sleep(400);
    for(int i=0;i<4;i++){if(slots[i]<1||XInputGetState(slots[i]-1,out s)!=0||s.report.lx!=12000+i||s.report.ry!=-3210||s.report.rt!=240||s.report.buttons!=(4096<<i))throw new Exception("XInput mismatch slot "+slots[i]);
    Console.WriteLine("Slot {0}: buttons {1:X4} LX {2} RY {3} RT {4}",slots[i],s.report.buttons,s.report.lx,s.report.ry,s.report.rt);}
   }finally{foreach(var t in targets)if(t!=IntPtr.Zero)bus.Remove(t);}
  }
  using(var hub=new Hub("127.0.0.1"))Console.WriteLine("UDP bind OK");
 }
}
