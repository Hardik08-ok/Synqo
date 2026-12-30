package app.synqo.pad;

import android.os.Handler;
import android.os.Looper;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.webkit.WebView;
import org.json.JSONArray;
import org.json.JSONException;

// Native events go straight to Link. Rendering is a separate, disposable snapshot.
final class TouchDriver implements View.OnTouchListener {
 private final WebView view;
 private final Main host;
 private final Handler ui=new Handler(Looper.getMainLooper());
 private TouchPad pad=new TouchPad();
 private boolean capturing,scheduled;
 private final Runnable left=()->unclick(TouchPad.L),right=()->unclick(TouchPad.R);
 TouchDriver(Main host,WebView view){
  this.view=view;this.host=host;view.setOnTouchListener(this);
 }
 void layout(String data,boolean fixed,boolean click,boolean vibe,int gain){
  cancel();
  pad=new TouchPad();pad.fixed=fixed;pad.clickEnabled=click;pad.haptics=vibe;pad.gain=gain*.01f;
  if(data.isEmpty())return;
  try{
   JSONArray zones=new JSONArray(data);
   for(int i=0;i<zones.length();i++){
    JSONArray z=zones.getJSONArray(i);
    pad.zones.add(new TouchPad.Zone(z.getInt(0),(float)z.getDouble(1),(float)z.getDouble(2),(float)z.getDouble(3),(float)z.getDouble(4),z.getBoolean(5),z.optInt(6,z.getInt(0))));
   }
  }catch(JSONException e){pad.zones.clear();}
 }
 void cancel(){
  ui.removeCallbacks(left);ui.removeCallbacks(right);capturing=false;pad.reset();
  if(host.link!=null)host.link.neutral();
  paint();
 }
 private void unclick(int k){pad.clicks&=~k;emit();}
 private void emit(){
  Link l=host.link;
  if(l!=null&&host.foreground&&host.pad){
   int m=pad.buttons();int[] a=pad.axes;
   l.input(m&0xffff,(m&TouchPad.LT)!=0?255:0,(m&TouchPad.RT)!=0?255:0,a[0],a[1],a[2],a[3]);
  }
  paint();
 }
 private void paint(){
  if(scheduled||!host.pad)return;
  scheduled=true;
  view.postOnAnimation(()->{
   scheduled=false;
   if(!host.pad||host.isDestroyed())return;
   int[] a=pad.axes;
   view.evaluateJavascript("paintPad("+pad.held+","+a[0]+","+a[1]+","+a[2]+","+a[3]+")",null);
  });
 }
 public boolean onTouch(View v,MotionEvent e){
  if(!host.pad||!host.foreground||host.link==null||!view.hasWindowFocus())return false;
  int type=e.getActionMasked(),idx=e.getActionIndex();
  if(type==MotionEvent.ACTION_CANCEL){boolean was=capturing;cancel();return was;}
  if(pad.zones.isEmpty())return false;
  float w=v.getWidth(),h=v.getHeight();
  boolean pulse=false;
  if(type==MotionEvent.ACTION_DOWN||type==MotionEvent.ACTION_POINTER_DOWN){
   int key=pad.press(e.getPointerId(idx),e.getX(idx)/w,e.getY(idx)/h,e.getEventTime());
   // WebView keeps gestures begun outside the pad. Other fingers still drive controls.
   if(type==MotionEvent.ACTION_DOWN)capturing=key!=0;
   if(key==0)return capturing;
   v.requestUnbufferedDispatch(e);
   pulse=key!=0&&key!=TouchPad.L&&key!=TouchPad.R;
  }else if(type==MotionEvent.ACTION_MOVE){
   for(int i=0;i<e.getPointerCount();i++)pad.move(e.getPointerId(i),e.getX(i)/w,e.getY(i)/h);
  }else if(type==MotionEvent.ACTION_UP||type==MotionEvent.ACTION_POINTER_UP){
   pad.move(e.getPointerId(idx),e.getX(idx)/w,e.getY(idx)/h);
   int k=pad.release(e.getPointerId(idx),e.getEventTime());
   if(k!=0){Runnable r=k==TouchPad.L?left:right;ui.removeCallbacks(r);ui.postDelayed(r,80);pulse=true;}
  }
  emit();
  if(pulse&&pad.haptics)view.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
  boolean consume=capturing;
  if(type==MotionEvent.ACTION_UP)capturing=false;
  return consume;
 }
}
