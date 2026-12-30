package app.synqo.pad;

import java.util.ArrayList;
import java.util.Arrays;

// Coordinates are relative to the WebView, so the same hit areas work at every density.
final class TouchPad {
 static final int L=64, R=128, LT=65536, RT=131072, DPAD=15;
 static final class Zone {
  final int key,output;
  final float x,y,w,h;
  final boolean round;
  int owner=-1;
  float startX,startY;
  long down;
  boolean tap;
  Zone(int key,float x,float y,float w,float h,boolean round){
   this(key,x,y,w,h,round,key);
  }
  Zone(int key,float x,float y,float w,float h,boolean round,int output){
   this.key=key;this.x=x;this.y=y;this.w=w;this.h=h;this.round=round;this.output=output;
  }
  boolean hit(float u,float v){
   double dx=(u-x)/w,dy=(v-y)/h;
   return round?dx*dx+dy*dy<=1:Math.abs(dx)<=1&&Math.abs(dy)<=1;
  }
 }
 final ArrayList<Zone> zones=new ArrayList<>();
 final int[] axes=new int[4];
 int held,clicks,steering;
 boolean fixed=true,clickEnabled=true,haptics=true;
 float gain=1;
 void reset(){
  for(Zone z:zones)z.owner=-1;
  held=clicks=steering=0;Arrays.fill(axes,0);
 }
 int press(int id,float u,float v,long at){
  for(Zone z:zones){
   if(z.owner!=-1||!z.hit(u,v))continue;
   if((z.key&DPAD)!=0&&steer(id,u,v))return z.key;
   z.owner=id;z.down=at;z.startX=u;z.startY=v;held|=z.key;
   if(z.key==L||z.key==R){
    z.tap=Math.hypot((u-z.x)/z.w,(v-z.y)/z.h)<.29;
    move(id,u,v);
   }
   return z.key;
  }
  return steer(id,u,v)?DPAD:0;
 }
 // One thumb steers the whole D-pad. Between two arrows it holds both. The middle is neutral.
 private boolean steer(int id,float u,float v){
  int seen=0;
  float left=1,top=1,right=0,bottom=0;
  for(Zone z:zones){
   if((z.key&DPAD)==0)continue;
   seen|=z.key;
   left=Math.min(left,z.x-z.w);right=Math.max(right,z.x+z.w);
   top=Math.min(top,z.y-z.h);bottom=Math.max(bottom,z.y+z.h);
  }
  if(seen!=DPAD)return false;
  double dx=(2*u-left-right)/(right-left),dy=(2*v-top-bottom)/(bottom-top),dist=Math.hypot(dx,dy);
  // 1.07 reaches the outer corners of the arrows. A thumb already steering may drift further.
  if((steering&1<<id)==0&&dist>1.07)return false;
  steering|=1<<id;
  int want=0;
  if(dist>.16){
   if(Math.abs(dy)>Math.abs(dx)*.5)want|=dy<0?1:2;
   if(Math.abs(dx)>Math.abs(dy)*.5)want|=dx<0?4:8;
  }
  for(Zone z:zones){
   if((z.key&DPAD)==0)continue;
   if(z.owner==id&&(want&z.key)==0){z.owner=-1;held&=~z.key;}
   else if(z.owner==-1&&(want&z.key)!=0){z.owner=id;held|=z.key;}
  }
  return true;
 }
 void move(int id,float u,float v){
  if((steering&1<<id)!=0){steer(id,u,v);return;}
  for(int i=0;i<zones.size();i++){
   Zone z=zones.get(i);
   if(z.owner!=id||z.key!=L&&z.key!=R)continue;
   double dx=(u-(fixed?z.startX:z.x))/z.w,dy=(v-(fixed?z.startY:z.y))/z.h;
   double dist=Math.hypot(dx,dy);
   // A tap that turns into a drag must never become a stick click.
   if(Math.hypot((u-z.startX)/z.w,(v-z.startY)/z.h)>.08)z.tap=false;
   double dead=.08;
   double factor=dist<=dead?0:Math.min(1,(dist-dead)*gain/(1-dead))/dist;
   int a=z.key==L?0:2;
   axes[a]=(int)Math.round(dx*factor*32767);
   axes[a+1]=(int)Math.round(-dy*factor*32767);
   return;
  }
 }
 int release(int id,long at){
  if((steering&1<<id)!=0){
   steering&=~(1<<id);
   for(Zone z:zones)if(z.owner==id){z.owner=-1;held&=~z.key;}
   return 0;
  }
  for(Zone z:zones)if(z.owner==id){
   z.owner=-1;held&=~z.key;
   if(z.key==L||z.key==R){
    int a=z.key==L?0:2;axes[a]=axes[a+1]=0;
    if(clickEnabled&&z.tap&&at-z.down<280){clicks|=z.key;return z.key;}
   }
   break;
  }
  return 0;
 }
 // Remap only digital actions. A stick drag still drives its own analog axes.
 int buttons(){
  int physical=(held&~(L|R))|clicks;
  if(physical==0)return 0;
  int result=0;
  for(int i=0;i<zones.size();i++){
   Zone z=zones.get(i);
   if((physical&z.key)!=0)result|=z.output;
  }
  return result;
 }
}
