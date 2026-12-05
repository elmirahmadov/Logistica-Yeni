# AzLogistics

Orijinal Logis uygulaması: sürücü portalı ve idarəetmə paneli, aynı tasarım ve aynı API.

Docker yoksa, uygulama kendi Postgres'ini açar:

```bash
cd logis
npm install
npm run dev
```

Docker ile:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

Uygulama: http://localhost:3000

Panel girişi, ekrandaki yer tutucu ile aynı e-postadır: `adil.ulvi@gmail.com` / `Admin1234!`

Sürücü demo: `+994 50 214 88 42` / `123456`

İlk açılışta şema Postgres'e yazılır ve örnek kayıtlar yüklenir. Maliyyə ve parametrlər sekmeleri orijinal uygulamada da sonraki faza ekranıdır.
