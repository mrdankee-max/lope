package org.telegram.ui;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.graphics.*;
import android.view.*;
import android.widget.*;
import android.graphics.drawable.GradientDrawable;
import org.telegram.ui.Components.blur3.LiquidGlassEffect;

/** LOPE's offline native entry point. No chat UI or authentication is exposed. */
public class LopeActivity extends Activity {
    private FrameLayout root;
    private LinearLayout page;
    private int tab = 0;
    private boolean archive;
    private boolean capturingBackdrop;
    private final String[] titles = {"Главная", "Контакты", "Настройки", "Профиль"};
    private int dp(float n) { return (int)(n * getResources().getDisplayMetrics().density + .5f); }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) { tab = state.getInt("tab"); archive = state.getBoolean("archive"); }
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        root = new FrameLayout(this); root.setBackgroundColor(Color.BLACK); setContentView(root);
        show(tab);
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out); out.putInt("tab", tab); out.putBoolean("archive", archive);
    }
    private TextView text(String s, int size, int color) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color);
        t.setPadding(dp(20),dp(14),dp(20),dp(14)); return t;
    }
    private LinearLayout card() {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0xff191919); bg.setCornerRadius(dp(24));
        c.setBackground(bg); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1,-2);
        p.setMargins(dp(14),dp(8),dp(14),dp(8)); page.addView(c,p); return c;
    }
    private void show(int selected) {
        tab = selected; root.removeAllViews();
        ScrollView scroll = new ScrollView(this); scroll.setFillViewport(true);
        page = new LinearLayout(this); page.setOrientation(LinearLayout.VERTICAL); page.setPadding(0,0,0,dp(112));
        scroll.addView(page); root.addView(scroll,new FrameLayout.LayoutParams(-1,-1));
        TextView title = text(selected == 0 ? "LOPE" : titles[selected],24,Color.WHITE);
        title.setGravity(Gravity.CENTER); page.addView(title);
        if (selected == 0) {
            page.addView(text("Чатов пока нет",26,Color.WHITE));
            page.addView(text("Переписка в этой версии отключена.",16,0xff888888));
        } else if (selected == 1) {
            LinearLayout c = card(); c.addView(text("Контакты",19,0xff6db8ff));
            c.addView(text("Контактов пока нет",22,Color.WHITE));
            c.addView(text("Доступ к адресной книге не запрашивается.",16,0xff888888));
        } else if (selected == 2) {
            LinearLayout account = card(); account.addView(text("Аккаунты",17,0xff6db8ff));
            TextView profile = text("Мой профиль  ›",21,Color.WHITE);
            profile.setOnClickListener(v -> show(3)); account.addView(profile);
            LinearLayout c = card(); c.addView(text("Оформление",17,0xff6db8ff));
            c.addView(text("Liquid Glass",21,Color.WHITE));
            c.addView(text("Нативное преломление • плавные переходы",15,0xff888888));
            c.addView(text("Конфиденциальность",21,Color.WHITE));
            c.addView(text("Нет чатов, сетевого входа и разрешений на контакты",15,0xff888888));
            LinearLayout about = card(); about.addView(text("LOPE · Native preview",20,Color.WHITE));
            about.addView(text("На основе Telegram Android. Неофициальное приложение.",15,0xff888888));
            String[] sections = {"Уведомления", "Данные и память", "Устройства", "Энергосбережение", "Язык", "Конфиденциальность", "Помощь"};
            LinearLayout menu = card();
            for (String section : sections) {
                GlassButton item = new GlassButton(section, scroll);
                item.setContentDescription(section);
                item.setOnClickListener(v -> openSection(section));
                menu.addView(item, new LinearLayout.LayoutParams(-1, dp(58)));
            }
        } else {
            TextView avatar = text("L",56,0xff6db8ff); avatar.setGravity(Gravity.CENTER); page.addView(avatar);
            String name = getPreferences(0).getString("name","Мой профиль");
            TextView label = text(name,25,Color.WHITE); label.setGravity(Gravity.CENTER); page.addView(label);
            TextView status = text("Локальный профиль",16,0xff888888); status.setGravity(Gravity.CENTER); page.addView(status);
            LinearLayout c = card(); c.addView(text("Имя",15,0xff888888));
            EditText edit = new EditText(this); edit.setSingleLine(true); edit.setText(name); edit.setTextColor(Color.WHITE); c.addView(edit);
            GlassButton save = new GlassButton("Сохранить", scroll);
            save.setOnClickListener(v -> { getPreferences(0).edit().putString("name",edit.getText().toString().trim()).apply(); label.setText(edit.getText()); });
            c.addView(save,new LinearLayout.LayoutParams(-1,dp(56)));
            LinearLayout tabs = new LinearLayout(this);
            for (int i=0;i<2;i++) {
                final boolean a=i==1;
                GlassButton b=new GlassButton(a?"Архив":"Публикации",scroll);
                b.setTextColor(archive==a?0xff6db8ff:Color.WHITE);
                b.setOnClickListener(v->{archive=a;show(3);}); tabs.addView(b,new LinearLayout.LayoutParams(0,dp(56),1));
            }
            page.addView(tabs);
            page.addView(text(archive?"Историй пока нет…":"Публикаций пока нет…",25,Color.WHITE));
        }
        LinearLayout dock = new LinearLayout(this); dock.setPadding(dp(8),0,dp(8),0);
        FrameLayout.LayoutParams dockParams = new FrameLayout.LayoutParams(-1,dp(74),Gravity.BOTTOM);
        dockParams.setMargins(dp(14),0,dp(14),dp(14)); root.addView(dock,dockParams);
        String[] icons={"⌂","♙","⚙","◎"};
        for(int i=0;i<4;i++) {
            final int index=i; GlassButton b=new GlassButton(icons[i]+"\n"+titles[i],scroll);
            b.setTextSize(12); b.setTextColor(i==tab?0xff6db8ff:Color.WHITE);
            b.setContentDescription(titles[i]); b.setOnClickListener(v->show(index));
            dock.addView(b,new LinearLayout.LayoutParams(0,-1,1));
        }
        if (!getPreferences(0).getBoolean("reduce_motion",false)) {
            scroll.setAlpha(0); scroll.setTranslationY(dp(10));
            scroll.animate().alpha(1).translationY(0).setDuration(320).start();
        }
    }
    /** Capture only the backdrop, never text or the glass itself. Shader unavailable below API 33. */
    private void openSection(String section) {
        show(2);
        page.removeAllViews();
        TextView heading = text(section, 24, Color.WHITE); page.addView(heading);
        TextView back = text("Назад", 18, 0xff6db8ff); back.setContentDescription("Назад");
        back.setOnClickListener(v -> show(2)); page.addView(back);
        LinearLayout c = card();
        if (section.equals("Энергосбережение")) {
            Switch reduce = new Switch(this); reduce.setText("Уменьшить движение"); reduce.setTextColor(Color.WHITE);
            reduce.setChecked(getPreferences(0).getBoolean("reduce_motion", false));
            reduce.setOnCheckedChangeListener((button, checked) -> getPreferences(0).edit().putBoolean("reduce_motion", checked).apply());
            c.addView(reduce);
        } else if (section.equals("Язык")) {
            c.addView(text("Русский", 21, Color.WHITE));
            c.addView(text("Другие языки пока не перенесены", 16, 0xff888888));
        } else if (section.equals("Данные и память")) {
            c.addView(text("Медиафайлы не загружались", 21, Color.WHITE));
            c.addView(text("Сетевое использование отсутствует", 16, 0xff888888));
        } else if (section.equals("Помощь")) {
            c.addView(text("LOPE — неофициальный нативный форк", 21, Color.WHITE));
            c.addView(text("Исходники Telegram сохранены под GPL-2.0. Это автономная версия без переписки.", 16, 0xff888888));
        } else {
            c.addView(text("Нужен подключённый аккаунт", 21, Color.WHITE));
            c.addView(text("Этот серверный раздел пока недоступен. Настройки Telegram не изменяются.", 16, 0xff888888));
        }
    }
    @Override public void onBackPressed() { show(2); }

    private class GlassButton extends TextView {
        private final View source;
        private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RenderNode node;
        private final LiquidGlassEffect effect;
        private Bitmap backdropBitmap;
        GlassButton(String label,View backdrop) {
            super(LopeActivity.this); source=backdrop; setText(label);setGravity(Gravity.CENTER);
            setTextSize(17);setTextColor(Color.WHITE);setClickable(true);setFocusable(true);
            setLayerType(View.LAYER_TYPE_NONE,null);
            if(Build.VERSION.SDK_INT>=33) {node=new RenderNode("LOPE glass");effect=new LiquidGlassEffect(node);}
            else {node=null;effect=null;}
        }
        @Override protected void onDraw(Canvas c) {
            if (capturingBackdrop) return;
            int w=getWidth(),h=getHeight(); float radius=dp(28);
            Path clip=new Path();clip.addRoundRect(new RectF(1,1,w-1,h-1),radius,radius,Path.Direction.CW);
            c.save();c.clipPath(clip);
            if(Build.VERSION.SDK_INT>=33 && c.isHardwareAccelerated() && effect!=null) {
                int[] here=new int[2],there=new int[2];getLocationInWindow(here);source.getLocationInWindow(there);
                if (backdropBitmap == null || backdropBitmap.getWidth()!=w || backdropBitmap.getHeight()!=h) {
                    if (backdropBitmap != null) backdropBitmap.recycle();
                    backdropBitmap = Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
                }
                backdropBitmap.eraseColor(Color.BLACK);
                Canvas capture = new Canvas(backdropBitmap);
                capture.translate(there[0]-here[0],there[1]-here[1]);
                capturingBackdrop = true;
                try { source.draw(capture); } finally { capturingBackdrop = false; }
                node.setPosition(0,0,w,h);
                Canvas recording = node.beginRecording(w,h);
                try { recording.drawBitmap(backdropBitmap,0,0,null); } finally { node.endRecording(); }
                effect.update(w,h,0,0,radius,radius,radius,radius,dp(8),1.7f,1.4f,0x30202028,0,0,1);
                c.drawRenderNode(node);
            }
            paint.setShader(new LinearGradient(0,0,w,h,new int[]{0x604d5868,0x90202028,0x50343b48},null,Shader.TileMode.CLAMP));
            c.drawRoundRect(new RectF(1,1,w-1,h-1),radius,radius,paint);paint.setShader(null);c.restore();
            paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(dp(1));paint.setColor(0x55ffffff);
            c.drawRoundRect(new RectF(1,1,w-1,h-1),radius,radius,paint);paint.setStyle(Paint.Style.FILL);
            super.onDraw(c);
        }
        @Override public boolean onTouchEvent(android.view.MotionEvent event) {
            if(event.getAction()==MotionEvent.ACTION_DOWN) animate().scaleX(.96f).scaleY(.96f).setDuration(100).start();
            if(event.getAction()==MotionEvent.ACTION_UP || event.getAction()==MotionEvent.ACTION_CANCEL) animate().scaleX(1).scaleY(1).setDuration(180).start();
            return super.onTouchEvent(event);
        }
    }
}

