using System;
using System.Runtime.InteropServices;
using System.Threading;
using System.Diagnostics;
class Probe {
 [StructLayout(LayoutKind.Sequential,Pack=1)] public struct State{public uint num; public Report report;}
 [DllImport("xinput1_4.dll")] public static extern uint XInputGetState(int i,out State s);
 public static void Main(string[] args){
  var sw=Stopwatch.StartNew();int msec=int.Parse(args[0]);
  bool[] seen=new bool[4];int[] changes=new int[4],flags=new int[4];uint[] last=new uint[4];
  while(sw.ElapsedMilliseconds<msec){
   for(int i=0;i<4;i++){
    State s;if(XInputGetState(i,out s)!=0)continue;
    if(!seen[i]){seen[i]=true;Console.WriteLine("Connected slot "+(i+1));}
    if(last[i]!=s.num){last[i]=s.num;changes[i]++;}
    Report r=s.report;int mask=(r.buttons!=0?1:0)|((r.lx|r.ly)!=0?2:0)|((r.rx|r.ry)!=0?4:0)|((r.rt|r.lt)!=0?8:0)|((r.buttons&192)!=0?16:0);
    if((mask&~flags[i])!=0){flags[i]|=mask;Console.WriteLine("Slot {0} active flags {1}",i+1,flags[i]);}
   }Thread.Sleep(10);
  }
  for(int i=0;i<4;i++)if(seen[i])Console.WriteLine("Slot {0} changes {1}, control groups {2}",i+1,changes[i],flags[i]);
 }
}
