# LOPE для Android

APK — это оболочка (Capacitor), которая открывает ваш задеплоенный сервер LOPE.
Бэкенд (Next.js + Postgres) внутри телефона работать не может, его нужно выложить в интернет по https.

## 1. Задеплоить сервер
Например Vercel + Neon/Supabase Postgres. Переменная `DATABASE_URL` — строка подключения,
затем `npx drizzle-kit push`, чтобы создать таблицы. Получится адрес вида https://lope.example.com

## 2. Собрать APK через GitHub (ничего ставить не нужно)
1. Залейте эту папку в репозиторий GitHub.
2. Settings → Secrets and variables → Actions → Variables → New: `LOPE_URL` = ваш https-адрес.
3. Actions → Build LOPE APK → Run workflow.
4. Через пару минут скачайте артефакт `LOPE-apk`, внутри app-debug.apk. Установите на телефон.

## Локально
```
cd mobile
LOPE_URL=https://lope.example.com node sync.mjs
npx cap open android   # Android Studio → Build → Build APK(s)
```
