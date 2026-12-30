package app.synqo.pad;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import android.graphics.*;
import android.hardware.Camera;
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
public class Scan extends Activity implements SurfaceHolder.Callback, Camera.PreviewCallback {
 Camera cam;SurfaceHolder holder;int w,h;long next;boolean done,resumed;
 public void onCreate(Bundle state){
  super.onCreate(state);FrameLayout f=new FrameLayout(this);
  SurfaceView v=new SurfaceView(this);f.addView(v);
  v.getHolder().addCallback(this);
  TextView tip=new TextView(this);tip.setText("Point at the Synqo QR on your PC");tip.setGravity(Gravity.CENTER);tip.setTextColor(Color.WHITE);tip.setTextSize(17);tip.setBackgroundColor(0xb0141518);tip.setPadding(22,78,22,40);
  f.addView(tip,new FrameLayout.LayoutParams(-1,-2,Gravity.TOP));
  Button cancel=new Button(this);cancel.setText("Enter code manually");cancel.setOnClickListener(view->finish());
  FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);lp.bottomMargin=100;f.addView(cancel,lp);
  setContentView(f);
 }
 public void surfaceCreated(SurfaceHolder surface){holder=surface;startCamera();}
 protected void onResume(){super.onResume();resumed=true;startCamera();}
 void startCamera(){
  if(!resumed||holder==null||cam!=null||done)return;
  try{
   cam=Camera.open();Camera.Parameters p=cam.getParameters();
   Camera.Size best=null;for(Camera.Size s:p.getSupportedPreviewSizes())if(s.width<=1280&&(best==null||s.width>best.width))best=s;
   if(best!=null)p.setPreviewSize(best.width,best.height);
   if(p.getSupportedFocusModes().contains("continuous-picture"))p.setFocusMode("continuous-picture");
   p.setPreviewFormat(ImageFormat.NV21);cam.setParameters(p);
   Camera.Size s=cam.getParameters().getPreviewSize();w=s.width;h=s.height;
   cam.setDisplayOrientation(90);cam.setPreviewDisplay(holder);cam.setPreviewCallback(this);cam.startPreview();
  }catch(Exception e){setResult(RESULT_CANCELED,new Intent());finish();}
 }
 public void surfaceChanged(SurfaceHolder h,int f,int x,int y){}
 public void surfaceDestroyed(SurfaceHolder ignored){holder=null;release();}
 void release(){if(cam!=null){cam.setPreviewCallback(null);cam.stopPreview();cam.release();cam=null;}}
 protected void onPause(){resumed=false;release();super.onPause();}
 public void onPreviewFrame(byte[] b,Camera c){
  long now=android.os.SystemClock.elapsedRealtime();if(c!=cam||now<next||done)return;next=now+140;
  try{
   BinaryBitmap img=new BinaryBitmap(new HybridBinarizer(new PlanarYUVLuminanceSource(b,w,h,0,0,w,h,false)));
   String value=new QRCodeReader().decode(img).getText();
   String[] fields=value.split("/");
   if(fields.length==3&&fields[0].equals("SYNQO1")&&Link.local(fields[1])&&fields[2].matches("[0-9]{6}")){
    done=true;setResult(RESULT_OK,new Intent().putExtra("value",value));finish();
   }
  }catch(Exception ignored){}
 }
}
