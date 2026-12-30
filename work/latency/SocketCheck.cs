using System;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;

class SocketCheck {
 [DllImport("kernel32.dll",SetLastError=true)]
 static extern bool GetHandleInformation(IntPtr handle,out uint flags);
 static void Verify(Socket socket){
  uint flags;
  if(!GetHandleInformation(socket.Handle,out flags)||(flags&1)!=0)
   throw new Exception("A child process could inherit the socket.");
 }
 public static void Main(){
  using(var udp=new UdpClient(AddressFamily.InterNetwork)){
   HubSockets.PreventInheritance(udp.Client);
   udp.Client.ExclusiveAddressUse=true;
   udp.Client.Bind(new IPEndPoint(IPAddress.Loopback,0));
   Verify(udp.Client);
  }
  var tcp=new TcpListener(IPAddress.Loopback,0);
  try{
   HubSockets.PreventInheritance(tcp.Server);
   tcp.ExclusiveAddressUse=true;
   tcp.Start(1);
   Verify(tcp.Server);
  }finally{tcp.Stop();}
  Console.WriteLine("PASS: Wi-Fi and USB listener handles are not inheritable.");
 }
}
