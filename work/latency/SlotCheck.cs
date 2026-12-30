using System;
using System.Runtime.InteropServices;
using System.Threading;
class SlotCheck{
 [DllImport("xinput1_4.dll")] static extern uint XInputGetState(int index,out State s);
 [StructLayout(LayoutKind.Sequential)] struct State {public uint packet;public Report report;}
 static int Occupied(){State s;int mask=0;for(int i=0;i<4;i++) if(XInputGetState(i,out s)==0)mask|=1<<i;return mask;}
 static void Main(){
  int before=Occupied();Console.WriteLine("Prior mask {0}",before);
  using(var bus=new Bus()){
   int slot;IntPtr t=bus.Add(out slot);
   try{Thread.Sleep(350);Console.WriteLine("Hub {0}, active mask {1}",slot,Occupied());}
   finally{bus.Remove(t);}
  }
  Thread.Sleep(500);Console.WriteLine("Final mask {0}",Occupied());
 }
}
