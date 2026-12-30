using System;
using System.Net;
using System.Net.Sockets;
using System.Threading;
class RetryCheck {
 static void Main(){
  string ip="127.0.0.2";
  using(var held=new UdpClient(AddressFamily.InterNetwork)){
   held.ExclusiveAddressUse=true;
   held.Client.Bind(new IPEndPoint(IPAddress.Parse(ip),Hub.Port));
   using(var hub=new Hub(ip)){
    if(hub.Address!="127.0.0.1")throw new Exception("Not in cable mode");
    string pin=hub.Pin;
    held.Close();
    Thread.Sleep(2800);
    if(hub.Address!=ip || hub.Pin!=pin)throw new Exception("No recovery");
    Console.WriteLine("PASS: busy UDP port, cable mode, auto recovery, same room");
   }
  }
 }
}
