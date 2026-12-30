package app.synqo.pad;
import java.net.*;
import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Arrays;
import java.util.ArrayDeque;
import java.util.concurrent.*;

final class Link implements Runnable {
 interface Events { void opened(int slot); void ping(int ms); void ended(String reason); }
 final Events listener;
 final String ip,code,name,device;
 final ArrayDeque<int[]> changes=new ArrayDeque<>();
 final boolean usb;
 private Socket cable;
 private DataInputStream incoming;
 private OutputStream outgoing;
 private volatile boolean rxFailed;
 private int[] latest;
 volatile boolean stop=false;
 volatile int battery=255;
 private final Mac signer;
 private DatagramSocket socket;
 private int seq,ms=0;
 private final long[] sent=new long[256];
 private final int[] ring=new int[256];
 private long lastAck; private static final class Reply{final byte[] data;final long at;Reply(byte[] b){data=b;at=now();}}
 Link(String ip,String code,String name,String device,Events listener) throws Exception{
  this.ip=ip;this.usb="USB".equals(ip);this.code=code;this.name=name;this.device=device;this.listener=listener;
  signer=Mac.getInstance("HmacSHA256");
 }
 static boolean local(String s){
  if(!s.matches("([0-9]{1,3}\\.){3}[0-9]{1,3}"))return false;
  String[] p=s.split("\\.");
  for(String a:p)if(Integer.parseInt(a)>255||a.length()>1&&a.startsWith("0"))return false;
  int x=Integer.parseInt(p[0]),y=Integer.parseInt(p[1]);
  return x==10||x==192&&y==168||x==172&&y>=16&&y<=31;
 }
 synchronized void input(int buttons,int lt,int rt,int lx,int ly,int rx,int ry){
  int[] state={buttons,lt,rt,lx,ly,rx,ry};
  if(Arrays.equals(latest,state))return;
  // Preserve digital edges. Only the newest position matters between them.
  int[] tail=changes.peekLast();
  if(tail!=null&&tail[0]==buttons&&tail[1]==lt&&tail[2]==rt)changes.removeLast();
  if(changes.size()>=16)changes.clear();
  latest=state;changes.addLast(state);notifyAll();
 }
 synchronized void neutral(){changes.clear();latest=null;input(0,0,0,0,0,0,0);}
 synchronized int[] take(long waitMs)throws InterruptedException{
  if(changes.isEmpty()&&waitMs>0&&!stop)wait(waitMs);
  return changes.pollFirst();
 }
 private static long now(){return System.nanoTime()/1000000L;}
 private static ByteBuffer packet(int type,int size){
  return ByteBuffer.allocate(4+size).order(ByteOrder.LITTLE_ENDIAN).put((byte)83).put((byte)81).put((byte)1).put((byte)type);
 }
 private void send(ByteBuffer buf,boolean auth)throws IOException {
  byte[] b=buf.array();
  if(auth){byte[] tag=signer.doFinal(b);b=Arrays.copyOf(b,b.length+16);System.arraycopy(tag,0,b,b.length-16,16);}
  if(usb){
   byte[] frame=new byte[b.length+1];frame[0]=(byte)b.length;
   System.arraycopy(b,0,frame,1,b.length);outgoing.write(frame);
  }else socket.send(new DatagramPacket(b,b.length));
 }
 private boolean valid(byte[] b){
  if(b.length<20)return false;
  byte[] tag=signer.doFinal(Arrays.copyOf(b,b.length-16));int diff=0;
  for(int i=0;i<16;i++)diff|=tag[i]^b[b.length-16+i];return diff==0;
 }
 private byte[] receive(int timeout)throws IOException{
  if(usb){
   cable.setSoTimeout(timeout);
   int n;
   try{n=incoming.readUnsignedByte();}catch(SocketTimeoutException ex){return null;}
   if(n<4||n>160)throw new IOException("Invalid USB reply.");
   byte[] b=new byte[n];incoming.readFully(b);
   return b[0]==83&&b[1]==81&&b[2]==1?b:null;
  }
  socket.setSoTimeout(timeout);byte[] buf=new byte[128];DatagramPacket p=new DatagramPacket(buf,buf.length);
  try{socket.receive(p);}catch(SocketTimeoutException e){return null;}
  return p.getLength()>=4&&buf[0]==83&&buf[1]==81&&buf[2]==1?Arrays.copyOf(buf,p.getLength()):null;
 }
 private static void failure(byte[] b)throws IOException{
  if(b==null||b[3]!=9||b.length!=5)return;
  String[] errors={"Pairing failed","Room locked. Unlock it on the PC.","Incorrect room code. Try again.","Room full. Free a slot on the PC.","Check the Xbox driver on your PC."};
  throw new IOException(errors[b[4]>=1&&b[4]<=4?b[4]:0]);
 }
 private int join()throws Exception{
  byte[] nonce=new byte[16];new SecureRandom().nextBytes(nonce);
  byte[] user=name.getBytes(StandardCharsets.UTF_8),model=device.getBytes(StandardCharsets.UTF_8);
  for(int k=0;k<5&&!stop;k++){
   send(packet(1,16).put(nonce),false);byte[] b=receive(650);failure(b);
   if(b==null||b.length!=36||b[3]!=2||!Arrays.equals(nonce,Arrays.copyOfRange(b,4,20)))continue;
   signer.init(new SecretKeySpec(code.getBytes(StandardCharsets.US_ASCII),"HmacSHA256"));
   signer.init(new SecretKeySpec(signer.doFinal(Arrays.copyOfRange(b,4,36)),"HmacSHA256"));
   ByteBuffer proof=packet(3,1+user.length+model.length).put((byte)user.length).put(user).put(model);
   for(int n=0;n<4&&!stop;n++){
    send(proof,true);b=receive(700);failure(b);
    if(b!=null&&b.length==21&&b[3]==4&&b[4]>=0&&b[4]<4&&valid(b))return b[4];
   }
  }
  throw new IOException(usb?"No USB reply. Enable USB in the Hub.":"No reply. Check Wi-Fi, PC IP and firewall.");
 }
 private void stream()throws Exception{
  int[] current=new int[7];lastAck=now();long lastUi=0;
  // One sender owns the MAC. The reader only queues acknowledgements.
  final BlockingQueue<Reply> replies=new ArrayBlockingQueue<>(64);
  Thread rx=new Thread(()->{
   try{while(!stop){byte[] b=receive(500);if(b!=null)replies.offer(new Reply(b));}}
   catch(IOException ignored){rxFailed=true;}
  },"Synqo recv");rx.setDaemon(true);rx.start();
  long lastSend=0,lastChange=0;
  ByteBuffer frame=packet(5,19);
  byte[] payload=frame.array(),wire=new byte[usb?40:39],tag=new byte[32];
  if(usb)wire[0]=39;
  DatagramPacket datagram=usb?null:new DatagramPacket(wire,wire.length);
  while(!stop){
   long age=now()-lastChange;
   // Input wakes the sender immediately. Repeat recent changes quickly on Wi-Fi to repair loss.
   long repeat=usb?32:(age<60?8:age<500?16:32);
   int[] next=take(repeat-(now()-lastSend));
   if(stop)break;
   if(next!=null){current=next;lastChange=now();}
   long tick=now();
   Reply reply;
   while((reply=replies.poll())!=null){
    byte[] b=reply.data;
    if(!valid(b))continue;
    if(b[3]==8)throw new IOException("The PC closed your connection.");
    if(b[3]==6&&b.length==24){
     int id=ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN).getInt(4);
     if(id>0&&ring[id&255]==id){lastAck=tick;ms=(int)Math.max(1,Math.min(9999,reply.at-sent[id&255]));ring[id&255]=0;}
    }
   }
   if(rxFailed||tick-lastAck>3800)throw new IOException(usb?"USB disconnected. Check the cable and rejoin.":"Connection lost. Check Wi-Fi and rejoin.");
   if(tick-lastUi>600){listener.ping(ms);lastUi=tick;}
   ++seq;ring[seq&255]=seq;sent[seq&255]=tick;
   frame.position(4);frame.putInt(seq).putShort((short)current[0]).put((byte)current[1]).put((byte)current[2]);
   for(int a=3;a<=6;a++)frame.putShort((short)current[a]);
   frame.put((byte)battery).putShort((short)ms);
   signer.update(payload);signer.doFinal(tag,0);
   int start=usb?1:0;
   System.arraycopy(payload,0,wire,start,23);System.arraycopy(tag,0,wire,start+23,16);
   if(usb)outgoing.write(wire);else socket.send(datagram);
   lastSend=tick;
  }
 }
 public void run(){
  String reason="";
  try{
   if((!usb&&!local(ip))||!code.matches("[0-9]{6}"))throw new IOException("Check the local PC IP and room code.");
   if(usb){
    cable=new Socket();cable.setTcpNoDelay(true);cable.connect(new InetSocketAddress("127.0.0.1",38428),1800);
    incoming=new DataInputStream(cable.getInputStream());outgoing=cable.getOutputStream();
   }else{
    socket=new DatagramSocket();socket.connect(InetAddress.getByName(ip),38427);
   }
   int slot=join();if(!stop){listener.opened(slot);stream();}
   send(packet(7,0),true);send(packet(7,0),true);
  } catch(Exception e){reason=e instanceof IOException&&e.getClass()==IOException.class?e.getMessage():usb?"Enable USB in Synqo Hub and check the cable.":"PC unreachable. Check Wi-Fi and PC IP.";}
  finally{boolean requested=stop;stop=true;if(socket!=null)socket.close();
   if(cable!=null)try{cable.close();}catch(IOException ignored){}
   listener.ended(requested?"":reason);}
 }
}
