package app.synqo.pad;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import android.net.wifi.WifiManager;
import android.view.*;
import android.webkit.*;
import android.graphics.Color;
import org.json.JSONObject;

public class Main extends Activity {
 TouchDriver touch;
 WifiManager.WifiLock wifi;
 void updateWifi(){
  boolean wanted=pad&&foreground&&link!=null&&!link.usb&&web.hasWindowFocus();
  try{
   if(wanted&&wifi==null){
    WifiManager service=(WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE);
    if(service==null)return;
    wifi=service.createWifiLock(Build.VERSION.SDK_INT>=29?WifiManager.WIFI_MODE_FULL_LOW_LATENCY:WifiManager.WIFI_MODE_FULL_HIGH_PERF,"Synqo:Pad");
    wifi.setReferenceCounted(false);
   }
   if(wifi!=null&&wanted!=wifi.isHeld()){if(wanted)wifi.acquire();else wifi.release();}
  }catch(RuntimeException unavailable){android.util.Log.w("Synqo","Wi-Fi performance mode unavailable");}
 }
 WebView web; volatile Link link; boolean pad=false,full=true; volatile boolean foreground;
 final Handler main=new Handler(Looper.getMainLooper());
 SharedPreferences prefs;
 void js(String s){main.post(()->{if(!isDestroyed())web.evaluateJavascript(s,null);});}
 static String q(String s){return JSONObject.quote(s);}
 void message(String s){js("problem("+q(s)+")");}
 void bars(){
  getWindow().getDecorView().setSystemUiVisibility(full?5894:0);
 }
 public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)bars();else touch.cancel();updateWifi();}
 protected void onCreate(Bundle b){
  super.onCreate(b);prefs=getSharedPreferences("pad",0);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  
  web=new WebView(this);touch=new TouchDriver(this,web);web.setBackgroundColor(Color.rgb(20,21,24));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setBlockNetworkLoads(true);s.setUseWideViewPort(true);s.setDomStorageEnabled(false);
  web.setWebChromeClient(new WebChromeClient(){ public boolean onConsoleMessage(ConsoleMessage c){if(c.messageLevel()==ConsoleMessage.MessageLevel.ERROR)android.util.Log.e("Synqo","Line "+c.lineNumber()+": "+c.message());return true;}});web.setWebViewClient(new WebViewClient(){ public void onPageFinished(WebView w,String url){js("if(typeof fit==='function') fit()");}public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}public boolean shouldOverrideUrlLoading(WebView w,String url){return true;}});
  web.addJavascriptInterface(new Bridge(),"Phone");
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);web.setLongClickable(false);web.setOnLongClickListener(v->true);
  setContentView(web);bars();try(java.io.InputStream in=getAssets().open("index.html")){java.io.ByteArrayOutputStream buf=new java.io.ByteArrayOutputStream();byte[] tmp=new byte[8192];int n;while((n=in.read(tmp))!=-1)buf.write(tmp,0,n);web.loadDataWithBaseURL("https://synqo.invalid/",buf.toString("UTF-8"),"text/html","UTF-8",null);}catch(Exception ex){throw new IllegalStateException(ex);}
 }
 int power(){int a=((BatteryManager)getSystemService(BATTERY_SERVICE)).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);return a>=0&&a<=100?a:255;}
 final class Bridge{ @JavascriptInterface public void exit(){main.post(()->finish());}
  @JavascriptInterface public String read(String k){return prefs.getString(k,"");}
  @JavascriptInterface public void save(String k,String v){
   if((k.matches("ip|name|options|transport")&&v.length()<250)||
      (k.matches("layout|layoutSwap|profiles")&&v.length()<=2048))prefs.edit().putString(k,v).apply();
  }
  @JavascriptInterface public void controls(String json,boolean fixed,boolean clicks,boolean vibe,int sensitivity){
   main.post(()->touch.layout(json,fixed,clicks,vibe,sensitivity));
  }
  @JavascriptInterface public void landscape(boolean on){main.post(()->{touch.cancel();pad=on;updateWifi();full=true;setRequestedOrientation(on?ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);bars();});}
  @JavascriptInterface public void toggle(){main.post(()->{full=!full;bars();});}
  @JavascriptInterface public void leave(){main.post(()->{touch.cancel();if(link!=null)link.stop=true;link=null;updateWifi();});}
  @JavascriptInterface public void scan(){main.post(()->{if(checkSelfPermission("android.permission.CAMERA")!=PackageManager.PERMISSION_GRANTED)requestPermissions(new String[]{"android.permission.CAMERA"},4);else scanner();});}
  @JavascriptInterface public void join(String ip,String code,String name){main.post(()->connect(ip,code,name));}
 }
 private void scanner(){startActivityForResult(new Intent(this,Scan.class),7);}
 public void onRequestPermissionsResult(int id,String[] p,int[] res){
  super.onRequestPermissionsResult(id,p,res);
  if(id==4&&res.length>0&&res[0]==0)scanner();else message("Camera unavailable. Enter the IP and code.");
 }
 protected void onActivityResult(int req,int result,Intent data){
  super.onActivityResult(req,result,data);
  if(req==7&&result==RESULT_OK&&data!=null)js("scanned("+q(data.getStringExtra("value"))+")");
  else if(req==7&&data!=null)message("Camera unavailable. Use manual pairing.");
 }
 void connect(String ip,String code,String name){
  if(link!=null||name.length()>14||name.trim().isEmpty())return;
  try{
   final String model=Build.MODEL.substring(0,Math.min(Build.MODEL.length(),20));
   final Link[] ref=new Link[1];
   link=ref[0]=new Link(ip,code,name,model,new Link.Events(){
    public void opened(int slot){main.post(()->{if(link==ref[0])js("connected("+slot+","+q(model)+","+link.battery+")");});}
    public void ping(int ms){main.post(()->{if(link==ref[0]){link.battery=power();js("ping("+ms+","+link.battery+")");}});}
    public void ended(String why){main.post(()->{if(link==ref[0]){link=null;updateWifi();js("dropped("+q(why)+")");}});}
   });
   link.battery=power();Link session=link;new Thread(()->{android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_DISPLAY);session.run();},"Synqo input").start();
  }catch(Exception ex){message("Could not start the controller.");}
 }
 protected void onResume(){super.onResume();foreground=true;bars();updateWifi();}
 protected void onPause(){foreground=false;touch.cancel();updateWifi();super.onPause();}
 protected void onStop(){if(link!=null){link.stop=true;js("dropped('App paused. Rejoin to continue.')");link=null;}super.onStop();}
 protected void onDestroy(){foreground=false;updateWifi();if(link!=null)link.stop=true;web.destroy();super.onDestroy();}
 public void onBackPressed(){js("goBack()");}
 public boolean onKeyDown(int key,KeyEvent e){if(key==KeyEvent.KEYCODE_BACK)return true;return super.onKeyDown(key,e);}
 public boolean onKeyUp(int key,KeyEvent e){if(key==KeyEvent.KEYCODE_BACK){onBackPressed();return true;}return super.onKeyUp(key,e);}
}
