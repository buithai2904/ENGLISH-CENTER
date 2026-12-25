HUONG DAN CLONE VA CHAY DU AN ENGLISH CENTER
============================================

Tai lieu nay huong dan thanh vien moi clone ma nguon va chay website,
backend, database MySQL va app mobile tren may Windows.

1. TONG QUAN
------------
- Web: React + Vite, thu muc client, mac dinh cong 5173.
- Backend: Node.js + Express, thu muc server, mac dinh cong 4000.
- Database: MySQL 8, ten database english_center.
- Mobile: React Native + Expo, thu muc mobile; app hien website bang WebView.
- Ma nguon web va backend duoc phuc vu tren may dev. Truy cap LAN chi danh
  cho cac thiet bi cung mang, khong phai cach deploy len Internet.

2. CAI DAT CONG CU
------------------
Can cai dat:
- Git.
- Node.js 20.6 tro len (nen dung ban LTS); npm duoc cai cung Node.js.
- MySQL Server 8 va MySQL Workbench hoac MySQL Command Line Client.
- (Tuy chon, neu chay app mobile) Expo Go tren dien thoai Android/iOS.

Kiem tra Git va Node.js trong PowerShell:

    git --version
    node --version
    npm --version

Kiem tra MySQL Command Line Client:

    mysql --version

Neu lenh mysql khong duoc nhan dien, mo MySQL Workbench de nap file schema
hoac them thu muc bin cua MySQL vao PATH.

3. CLONE DU AN
--------------
Mo PowerShell tai thu muc muon luu ma nguon, sau do chay:

    git clone https://github.com/buithai2904/ENGLISH-CENTER.git
    cd ENGLISH-CENTER

Kiem tra cac thu muc chinh:

    Get-ChildItem

Du an khong co package.json o thu muc goc. Cai dependency rieng cho tung
ung dung trong cac thu muc client, server va mobile.
Trong cac buoc ben duoi, cac lenh `cd server`, `cd client` va `cd mobile`
gia dinh terminal dang o thu muc goc ENGLISH-CENTER. Neu mo terminal moi,
hay mo workspace ENGLISH-CENTER trong VS Code de terminal bat dau tai day.

4. TAO DATABASE MYSQL
---------------------
4.1. Tao database va du lieu mau cho lan cai dat moi

File database/schema.sql tao database english_center, tao cac bang va chen
mot so lop/hoc sinh mau. Nap file bang mot trong hai cach sau.

Cach A - MySQL Workbench:
1. Mo MySQL Workbench va ket noi den MySQL Server tren may.
2. Chon File > Open SQL Script, mo:
   ENGLISH-CENTER/database/schema.sql
3. Chay toan bo script (nut tia set).
4. Xac nhan database english_center va cac bang da duoc tao.

Cach B - Command Prompt (cmd), tai thu muc goc cua repo:

    mysql -u root -p < database\schema.sql

Nhap mat khau MySQL khi duoc yeu cau. Neu tai khoan MySQL khong phai root,
thay root bang ten tai khoan co quyen tao database va bang.

CANH BAO: schema.sql co lenh DROP TABLE cho cac bang trong database
english_center. Chi chay cach nay khi cai moi va chap nhan tao lai/xoa du
lieu cu trong cac bang do. Khong nap schema.sql vao database dang dung hoac
co du lieu can giu. Neu dang nang cap database cu, sao luu truoc va lam theo
danh sach migration trong README.md, theo dung thu tu 001 den 013.

5. CAU HINH VA CHAY BACKEND
---------------------------
Mo mot cua so PowerShell moi:

    cd server
    npm ci

Repo hien chua co file server/.env.example. Tu tao file server/.env bang
VS Code, voi noi dung sau; thay DB_PASSWORD bang mat khau MySQL cua may:

    PORT=4000
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=MAT_KHAU_MYSQL_CUA_BAN
    DB_NAME=english_center

Khong commit file .env hoac chia se mat khau database. Neu mat khau co ky
tu dac biet, co the dat gia tri trong dau nhay kep, vi du:

    DB_PASSWORD="mat-khau-cua-ban"

Sau khi da nap schema va tao file .env, khoi dong API:

    npm run dev

Backend mac dinh chay tai http://localhost:4000. Giu cua so nay mo trong
suot thoi gian su dung website. Loi ket noi MySQL thuong do MySQL Server
chua chay, sai DB_USER/DB_PASSWORD, hoac chua nap schema.sql.

TAI KHOAN MAU - LUU Y:
Script server/src/seed.js trong repo hien tai co lech ten tai khoan: script
tao admin va cac user giaovienThai/giaovienBinh/giaovienNhi/giaovienKhanh,
nhung sau do lai tim giaovien1 va trogiang1. Vi vay `npm run seed` co the
bao loi sau khi da chen cac user va chua hoan tat gan nhan su vao lop.
Tai khoan admin duoc chen truoc loi la admin / admin123. Cac tai khoan giao
vien trong script la:
  giaovienThai / gv1abc
  giaovienBinh / gv2abc
  giaovienNhi / gv3abc
  giaovienKhanh / gv4abc

Day la tai khoan phat trien mau, khong dung cho moi truong that. Hien trang
chu va cac trang cong khai van chay duoc neu khong chay seed; chuc nang dang
nhap/quan tri can co tai khoan trong bang users. Neu can gan giao vien vao
lop de kiem thu, hay sua dong tao user trong seed.js cho khop giaovien1 va
trogiang1, hoac cap nhat phan truy van gan lop theo tai khoan thuc te truoc
khi chay lai `npm run seed`.

6. CAU HINH VA CHAY WEBSITE
---------------------------
Mo cua so PowerShell khac, giu backend dang chay:

    cd client
    npm ci
    npm run dev

Truy cap tren may dang chay:
  http://localhost:5173

Vite chuyen cac request /api sang backend tai localhost:4000; do do can giu
ca frontend va backend dang chay. Neu doi cong backend, cap nhat PORT trong
server/.env va dia chi proxy trong client/vite.config.js cho trung khop.

Lenh build de kiem tra dong goi frontend:

    npm run build

7. CHAY QUA MANG LAN
--------------------
De mo website tren dien thoai hoac may khac cung Wi-Fi:
1. Tren may chay du an, mo PowerShell va chay `ipconfig`.
2. Tim IPv4 Address cua card Wi-Fi/Ethernet dang ket noi, vi du 192.168.1.15.
3. Dam bao Vite va backend deu dang chay tren may chu.
4. Mo `http://<IP-LAN>:5173` tren thiet bi khac, vi du:
   http://192.168.1.15:5173
5. Neu Windows Firewall hien thong bao, cho phep Node.js tren mang Private.
   Thiet bi va may chu phai cung mang; VPN, firewall/router isolation co the
   ngan ket noi.

Vite da duoc cau hinh bind 0.0.0.0. Backend cung bind 0.0.0.0. Trinh duyet
tren dien thoai goi /api qua Vite proxy tren may chu, nen khong can sua API
URL cho web. Neu trang web mo duoc nhung API loi, kiem tra backend, MySQL
va proxy trong client/vite.config.js.

8. CHAY APP MOBILE (EXPO)
-------------------------
App mobile la WebView mo website, do vay can cho website web chay truoc.

1. Lay IPv4 LAN hien tai tren may chu bang `ipconfig`.
2. Mo mobile/App.js va doi hang WEB_URL thanh IP LAN cua may chu, vi du:

       const WEB_URL = 'http://192.168.1.15:5173';

   Khong dung localhost trong dien thoai: localhost tren dien thoai la chinh
   dien thoai, khong phai may tinh chay Vite.
3. Mo PowerShell:

       cd mobile
       npm ci
       npx expo start

4. Dien thoai va may tinh cung mang Wi-Fi. Quet QR bang Expo Go neu phien
   ban Expo Go tren dien thoai tuong thich SDK cua du an.
5. De web hien thi trong WebView, Vite van phai chay va dien thoai truy cap
   duoc `http://<IP-LAN>:5173`.

Moi lan may chu doi mang/IP, cap nhat WEB_URL va khoi dong lai app neu can.
Neu Expo khong ket noi duoc, thu lenh `npx expo start --tunnel` (can Internet)
hoac kiem tra firewall va ket noi LAN.

9. CAC LOI THUONG GAP
---------------------
- `npm ci` that bai: kiem tra dang o dung thu muc client/server/mobile va
  da cai Node.js 20.6 tro len.
- API khong ket noi duoc database: kiem tra MySQL Service dang chay, noi
  dung server/.env, va da nap database/schema.sql.
- Website hien loi API: backend phai chay o cong 4000; Vite phai chay o
  cong 5173. Xem log trong ca hai cua so terminal.
- May khac khong mo duoc website: dung IP LAN thay vi localhost, cung mang,
  cho phep Node.js tren firewall Private va khong dung nham IP VPN.
- Mo duoc web nhung khong dang nhap: kiem tra bang users va luu y ve script
  seed.js tai muc 5.
- App mobile hien trang loi/khong tai duoc: cap nhat WEB_URL trong mobile/
  App.js dung IP LAN cua may chu; khong dong terminal Vite.

10. CAC LENH DUNG DICH VU
-------------------------
- Dung Vite, backend hoac Expo: nhan Ctrl+C trong terminal tuong ung.
- Khoi dong lai backend: `cd server` roi `npm run dev`.
- Khoi dong lai website: `cd client` roi `npm run dev`.
- Khoi dong lai app mobile: `cd mobile` roi `npx expo start`.

11. LUU Y KHI LAM VIEC NHOM
---------------------------
- Moi thanh vien tu tao server/.env voi thong tin MySQL tren may minh.
- Khong commit .env, mat khau, token, hoac du lieu that len GitHub.
- Moi nguoi co database MySQL rieng. Nap schema.sql tao du lieu mau doc lap
  tren may moi; thao tac thay doi du lieu khong tu dong dong bo giua cac may.
- Khi pull thay doi co migration database, doc README.md va chay migration
  theo thu tu; sao luu database truoc khi thay doi schema.
- Khong chay schema.sql de cap nhat database da co du lieu vi script co the
  xoa cac bang hien tai.

12. CAU TRUC THU MUC LIEN QUAN
------------------------------
  client/                 Website React/Vite
  server/                 API Node.js/Express
  database/schema.sql     Tao database, bang va du lieu mau
  database/migrations/    Cac migration cho database cu
  mobile/                 App Expo/WebView
  README.md               Mo ta tinh nang va tai lieu hien co
  readme_v2.txt           Huong dan clone va chay chi tiet
