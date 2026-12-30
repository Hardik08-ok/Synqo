package app.synqo.pad;
public class PadChecks {
 static void check(boolean value,String msg){if(!value)throw new AssertionError(msg);}
 public static void main(String[] args)throws Exception{
  TouchPad p=new TouchPad();
  p.zones.add(new TouchPad.Zone(64,.25f,.5f,.12f,.25f,true));
  p.zones.add(new TouchPad.Zone(128,.65f,.5f,.12f,.25f,true));
  p.zones.add(new TouchPad.Zone(4096,.91f,.5f,.06f,.12f,true));
  p.press(4,.33f,.5f,10);p.press(9,.62f,.4f,10);
  check(p.buttons()==0&&p.axes[0]==0&&p.axes[1]==0&&p.axes[2]==0&&p.axes[3]==0,"jump on contact");
  p.move(4,.332f,.502f);check(p.axes[0]==0&&p.axes[1]==0,"noise");
  check(p.press(11,.25f,.5f,21)==0,"duplicate finger");
  p.press(12,.91f,.5f,25);p.move(4,.46f,.5f);p.move(9,.62f,.1f);
  check(p.buttons()==4096&&p.axes[0]==32767&&p.axes[3]==32767,"simultaneous");
  p.release(4,125);check(p.axes[0]==0&&p.axes[3]==32767&&p.buttons()==4096,"independent release");
  p.release(9,145);p.release(12,150);check(p.axes[3]==0&&p.buttons()==0,"silent return");
  p.press(13,.35f,.5f,155);p.release(13,205);check(p.buttons()==0,"off-centre click");
  p.press(12,.25f,.5f,260);p.release(12,319);check(p.buttons()==64,"L3");
  p.reset();p.clickEnabled=false;
  p.press(6,.65f,.5f,355);p.release(6,370);check(p.buttons()==0,"click disabled");
  p.fixed=false;p.press(1,.33f,.5f,50);check(p.axes[0]>0,"classic");p.reset();
  p.fixed=false;p.clickEnabled=true;
  p.press(1,.274f,.5f,50);p.release(1,110);check(p.buttons()==64,"classic centre tap");p.reset();
  p.press(1,.274f,.5f,50);p.move(1,.3f,.5f);p.release(1,110);check(p.buttons()==0,"classic drag is not a click");p.reset();
  // Live D-pad geometry: arrows around (.343,.719) on the 918 by 424 board.
  TouchPad d=new TouchPad();
  d.zones.add(new TouchPad.Zone(1,.343f,.606f,.032f,.08f,false));
  d.zones.add(new TouchPad.Zone(8,.395f,.719f,.037f,.068f,false));
  d.zones.add(new TouchPad.Zone(2,.343f,.833f,.032f,.08f,false));
  d.zones.add(new TouchPad.Zone(4,.291f,.719f,.037f,.068f,false));
  d.zones.add(new TouchPad.Zone(4096,.42f,.55f,.02f,.04f,true));
  d.press(1,.343f,.606f,0);check(d.buttons()==1,"Up");
  d.move(1,.39f,.61f);check(d.buttons()==9,"slide to Up+Right");
  d.move(1,.40f,.719f);check(d.buttons()==8,"slide to Right");
  d.move(1,.343f,.719f);check(d.buttons()==0,"middle is neutral");
  d.move(1,.343f,.99f);check(d.buttons()==2,"drift past the edge keeps Down");
  d.press(2,.291f,.719f,5);check(d.buttons()==6,"second finger adds Left");
  d.release(1,9);check(d.buttons()==4,"first finger releases only its own arrow");
  d.release(2,10);check(d.buttons()==0&&d.steering==0,"D-pad release");
  check(d.press(3,.39f,.61f,11)!=0&&d.buttons()==9,"press on a diagonal");d.release(3,12);
  check(d.press(3,.42f,.55f,13)==4096&&d.buttons()==4096,"a button beside the D-pad wins");d.release(3,14);
  check(d.press(3,.2f,.4f,15)==0&&d.buttons()==0,"outside the D-pad");
  System.out.println("PASS D-pad slide, diagonals, two fingers, neutral middle, classic centre tap");
  TouchPad custom=new TouchPad();
  custom.zones.add(new TouchPad.Zone(4096,.9f,.2f,.05f,.05f,true,TouchPad.RT));
  custom.zones.add(new TouchPad.Zone(TouchPad.RT,.9f,.4f,.05f,.05f,false,4096));
  custom.zones.add(new TouchPad.Zone(TouchPad.L,.3f,.5f,.1f,.15f,true,1));
  custom.zones.add(new TouchPad.Zone(1,.6f,.25f,.05f,.05f,false,TouchPad.L));
  custom.press(1,.9f,.2f,0);check(custom.buttons()==TouchPad.RT,"A sends RT");
  custom.press(2,.9f,.4f,1);check(custom.buttons()==(4096|TouchPad.RT),"RT sends A simultaneously");
  custom.release(1,40);check(custom.buttons()==4096,"independent trigger release");
  custom.press(3,.3f,.5f,50);custom.move(3,.45f,.5f);
  check(custom.axes[0]==32767&&custom.buttons()==4096,"remap leaves axes independent");
  custom.release(3,100);custom.release(2,101);
  custom.press(4,.6f,.25f,102);check(custom.buttons()==TouchPad.L,"Up sends L3");
  custom.release(4,104);custom.press(5,.3f,.5f,110);custom.release(5,160);
  check(custom.buttons()==1,"L3 sends Up");custom.reset();check(custom.buttons()==0,"remap neutral");
  System.out.println("PASS Xbox action swaps, triggers, stick taps, axes, multi-touch and release");
  Link l=new Link("USB","123456","Test","Test",null);
  for(int n=1;n<=100;n++)l.input(0,0,0,n,0,0,0);
  l.input(4096,0,0,105,0,0,0);l.input(4096,0,0,112,0,0,0);l.input(0,0,0,115,0,0,0);
  check(l.changes.size()==3,"backlog");check(l.take(0)[3]==100&&l.take(0)[0]==4096&&l.take(0)[3]==115,"input order");
  l.input(1,0,255,223,0,0,0);l.neutral();check(l.changes.size()==1&&l.take(0)[3]==0,"cancel");
  System.out.println("PASS fixed L/R, jitter, independent fingers, release, L3/R3, classic, button edges, motion coalescing, cancel");
 }
}
