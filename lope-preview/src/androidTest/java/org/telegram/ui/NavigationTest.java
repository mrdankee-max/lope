package org.telegram.ui;
import android.test.InstrumentationTestCase;
import android.content.Intent;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
public class NavigationTest extends InstrumentationTestCase {
 private LopeActivity activity;
 private View find(View v, String s) {
  if (s.equals(v.getContentDescription())) return v;
  if (v instanceof TextView && s.contentEquals(((TextView)v).getText())) return v;
  if (v instanceof ViewGroup) for(int i=0;i<((ViewGroup)v).getChildCount();i++) {View r=find(((ViewGroup)v).getChildAt(i),s);if(r!=null)return r;}
  return null;
 }
 private void click(String s) throws Exception {
  getInstrumentation().runOnMainSync(() -> {View v=findClickable(activity.getWindow().getDecorView(),s);assertNotNull(s,v);assertTrue(v.performClick());});
  getInstrumentation().waitForIdleSync();
 }
 private View findClickable(View v,String s) {
  if(v.isClickable() && (s.equals(v.getContentDescription()) || (v instanceof TextView && s.contentEquals(((TextView)v).getText())))) return v;
  if(v instanceof ViewGroup) for(int i=0;i<((ViewGroup)v).getChildCount();i++) {View r=findClickable(((ViewGroup)v).getChildAt(i),s);if(r!=null)return r;}
  return null;
 }
 public void testNavigation() throws Exception {
  Intent i=new Intent(getInstrumentation().getTargetContext(),LopeActivity.class);i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  activity=(LopeActivity)getInstrumentation().startActivitySync(i);
  try {
   click("Контакты");click("Настройки");
   for(String s:new String[]{"Уведомления","Данные и память","Устройства","Энергосбережение","Язык","Конфиденциальность","Помощь"}) {click(s);click("Назад");}
   click("Профиль");click("Архив");click("Публикации");click("Сохранить");click("Главная");
   getInstrumentation().runOnMainSync(() -> assertNotNull(find(activity.getWindow().getDecorView(),"Чатов пока нет")));
  } finally {activity.finish();}
 }
}
