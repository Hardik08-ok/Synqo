# Run TouchDriver with synthetic events in a local JVM. Android framework calls are stubbed.
$ErrorActionPreference='Stop'
$native=Join-Path $PSScriptRoot '..\native'
$java=if($env:JAVA_HOME){"$env:JAVA_HOME\bin"}else{'C:\Program Files\Android\Android Studio\jbr\bin'}
$test=New-Item -ItemType Directory (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N')))
Push-Location $test.FullName
try {
$driver=(Get-Content "$native\TouchDriver.java" -Raw) -replace '(?m)^import (android|org\.json)\..*;\r?\n',''
$driver | Set-Content -Encoding utf8 TouchDriver.java
@'
package app.synqo.pad;
class Main{boolean foreground=true,pad=true;Link link;boolean isDestroyed(){return false;}}
class Handler{Handler(Looper l){}void removeCallbacks(Runnable r){}void postDelayed(Runnable r,int t){}}
class Looper{static Looper getMainLooper(){return null;}}
class HapticFeedbackConstants{static final int KEYBOARD_TAP=1;}
class View{
 interface OnTouchListener{}
 int getWidth(){return 100;}int getHeight(){return 100;}
 void requestUnbufferedDispatch(MotionEvent e){}void performHapticFeedback(int k){}
}
class WebView extends View{
 void setOnTouchListener(View.OnTouchListener t){}void postOnAnimation(Runnable r){r.run();}
 void evaluateJavascript(String s,Object o){}boolean hasWindowFocus(){return true;}
}
class JSONException extends RuntimeException{}
class JSONArray{
 JSONArray(String data){}int length(){return 1;} JSONArray getJSONArray(int n){return this;}
 int getInt(int i){return 4096;}double getDouble(int i){return i<=2?.5:.1;}
 boolean getBoolean(int i){return false;}int optInt(int n,int fallback){return fallback;}
}
class MotionEvent {
 static final int ACTION_DOWN=0,ACTION_POINTER_DOWN=5,ACTION_MOVE=2,ACTION_UP=1,ACTION_POINTER_UP=6,ACTION_CANCEL=3;
 int type,index;float x;MotionEvent(int t,int i,int v){type=t;index=i;x=v;}
 int getActionMasked(){return type;}int getActionIndex(){return index;}int getPointerId(int i){return i;}
 long getEventTime(){return 200;}float getX(int i){return x;}float getY(int i){return 50;}int getPointerCount(){return index+1;}
}
class MotionCheck{
 public static void main(String[] args)throws Exception{
  Main host=new Main();WebView w=new WebView();Link l=host.link=new Link("USB","123456","TEST","test",null);
  TouchDriver d=new TouchDriver(host,w);d.layout("test",true,true,false,100);
  assert !d.onTouch(w,new MotionEvent(0,0,5));
  d.onTouch(w,new MotionEvent(5,1,50));
  assert l.changes.peekLast()[0]==4096:"blank first finger suppressed A";
  d.onTouch(w,new MotionEvent(6,1,50));assert l.changes.peekLast()[0]==0:"release lost";
  assert !d.onTouch(w,new MotionEvent(1,0,5)):"pass through blank gesture";
  assert d.onTouch(w,new MotionEvent(0,0,50));assert l.changes.peekLast()[0]==4096;
  assert d.onTouch(w,new MotionEvent(3,0,50));assert l.changes.peekLast()[0]==0:"cancel lost";
  assert d.onTouch(w,new MotionEvent(0,0,50));assert d.onTouch(w,new MotionEvent(1,0,50));
  assert l.changes.peekLast()[0]==0;
  System.out.println("PASS missed first touch, second finger, release, cancellation, ordinary tap");
 }
}
'@|Set-Content -Encoding utf8 MotionCheck.java
& "$java\javac.exe" -d . "$native\TouchPad.java" "$native\Link.java" TouchDriver.java MotionCheck.java
if($LASTEXITCODE){throw 'Compile failed'}
& "$java\java.exe" -ea -cp . app.synqo.pad.MotionCheck
if($LASTEXITCODE){throw 'Motion assertion failed'}
}finally{Pop-Location}
