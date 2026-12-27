# qr-toolbox

免登入的 QR Code 小工具。純 HTML 和 JavaScript,沒有後端,所有資料只在瀏覽器裡處理。

網站:https://michelle-hung.github.io/qr-toolbox/

## 工具

### [TWQR 永久收款碼](https://michelle-hung.github.io/qr-toolbox/twqr/)

讀出 TWQR 個人轉帳收款碼裡的銀行代碼和帳號,重新產生一張不帶效期的 QR Code。

- 可以選截圖、用相機掃描,或直接輸入帳號
- 可以加上顯示名稱、固定金額和中間的圖片
- 不支援店家購物碼、繳費碼和付款碼

使用前請先用銀行 App 掃描核對帳號,並試轉 1 元。欄位格式來自公開的逆向整理,不是官方規格,本專案與財金公司或任何銀行無關。

## 開發

沒有建置步驟,每個工具是一個資料夾裡的單一 `index.html`。相機掃描需要 https 或 localhost:

```sh
python3 -m http.server 8000
```

## 授權

[MIT](LICENSE)。使用的第三方程式庫見 [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES)。
