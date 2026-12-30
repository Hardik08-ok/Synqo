using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Reflection;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using QRCoder;

class Synqo:Form{
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 readonly WebView2 view=new WebView2();
 readonly Timer timer=new Timer();
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 Hub hub;UsbBridge usb;bool changingUsb;string[] ips;string lastPin="";bool test;
 public Synqo(){
  float dpi;using(var g=Graphics.FromHwnd(IntPtr.Zero))dpi=g.DpiX/96;
  Text="Synqo Hub";ClientSize=new Size((int)(1120*dpi),(int)(748*dpi));MinimumSize=new Size((int)(730*dpi),(int)(540*dpi));
  StartPosition=FormStartPosition.CenterScreen;BackColor=Color.FromArgb(20,21,24);
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  view.DefaultBackgroundColor=BackColor;view.Dock=DockStyle.Fill;Controls.Add(view);
  Shown+=Ready;FormClosing+=(s,e)=>{timer.Stop();if(usb!=null)usb.Dispose();if(hub!=null)hub.Dispose();};
 }
 async void Ready(object sender,EventArgs args){
  try{
   ips=Hub.Addresses();
   hub=new Hub(ips.Length==0?"127.0.0.1":ips[0]);usb=new UsbBridge(hub);
   string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Synqo","WebView");
   var env=await CoreWebView2Environment.CreateAsync(null,folder,null);
   if(IsDisposed)return;
   await view.EnsureCoreWebView2Async(env);
   var v=view.CoreWebView2;
   v.Settings.AreDevToolsEnabled=false;v.Settings.AreDefaultContextMenusEnabled=false;v.Settings.IsStatusBarEnabled=false;v.Settings.IsZoomControlEnabled=false;
   v.Settings.AreBrowserAcceleratorKeysEnabled=false;
   v.NavigationStarting+=(s,e)=>{if(e.Uri!="about:blank"&&!e.Uri.StartsWith("data:text/html"))e.Cancel=true;};
   v.NewWindowRequested+=(s,e)=>{e.Handled=true;};
   v.WebMessageReceived+=(s,e)=>Command(e.TryGetWebMessageAsString());
   timer.Interval=250;timer.Tick+=(s,e)=>{if(WindowState!=FormWindowState.Minimized)Push();};
   using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("hub.html")))v.NavigateToString(reader.ReadToEnd());
  }catch(Exception ex){MessageBox.Show(this,ex.Message,"Synqo could not start",MessageBoxButtons.OK,MessageBoxIcon.Warning);Close();}
 }
 async void Command(string s){
  if(s=="usb"){
   if(changingUsb)return;
   changingUsb=true;
   string message="";
   try{
    await System.Threading.Tasks.Task.Run(()=>{if(usb.Enabled)usb.Dispose();else usb.Enable();});
    message=usb.Enabled?"USB ready. Choose USB on the phone.":"USB disabled";
   }catch(Exception ex){message=ex.Message;}
   changingUsb=false;
   if(!IsDisposed&&view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {usbEnabled=usb.Enabled,notice=message}));
   return;
  }
  int i;
  if(s=="ready"){lastPin="";timer.Start();view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {usbEnabled=usb.Enabled}));}
  if(s=="test"||s=="lobby"){test=s=="test";timer.Interval=test?34:250;}
  if(s=="lock")hub.Toggle();
  if(s=="rotate")hub.Rotate();
  if(s=="copyIp"||(s=="copy"&&!hub.Locked)){
   try{
    Clipboard.SetText(s=="copyIp"?hub.Address:hub.Pin);
    view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {notice=s=="copyIp"?"IP address copied":"Room code copied"}));
   }catch(System.Runtime.InteropServices.ExternalException){
    view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {notice="Clipboard busy. Try again."}));
   }
  }
  if(s.StartsWith("remove:")&&Int32.TryParse(s.Substring(7),out i))hub.Drop(i);
  Push();
 }
 void Push(){
  if(hub==null||view.IsDisposed)return;
  string address=hub.Address, pin=hub.Pin;
  if(lastPin!=address+"/"+pin){
   lastPin=address+"/"+pin;
   using(var qr=new QRCodeGenerator())
   using(var data=qr.CreateQrCode("SYNQO1/"+lastPin,QRCodeGenerator.ECCLevel.M))
   using(var png=new PngByteQRCode(data)){
    view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {address=address,qr=Convert.ToBase64String(png.GetGraphic(8))}));
   }
  }
  view.CoreWebView2.PostWebMessageAsJson(json.Serialize(hub.Snapshot()));
 }
 [STAThread] static void Main(){SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Synqo());}
}
