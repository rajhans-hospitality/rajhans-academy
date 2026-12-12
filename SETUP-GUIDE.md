# Rajhans Academy – Setup Guide

This guide connects the app to a Google Sheet so every score is saved and the Team dashboard works. It takes about 15 minutes, once. Until then the app runs in **demo mode**: anyone can open it, but scores stay on each phone.

## What is in the package

| File | What it is |
| --- | --- |
| `index.html` | The app (all screens) |
| `style.css` | The look (matches the Executive Hospitality Dashboard) |
| `data.js` | Menu data: 159 items, Hinglish and English lines, photos, 21-step learning path |
| `config.js` | Settings – the only file you edit (Apps Script link) |
| `sw.js`, `manifest.json`, icons | Offline use and "Add to Home Screen" |
| `backend/Code.gs` | Google Apps Script that saves scores to the Google Sheet |

## Step 1 – Create the Google Sheet (5 minutes)

1. Open Google Sheets with the company Google account and create a blank sheet named **Rajhans Academy – Training Records**.
2. Click **Extensions > Apps Script**.
3. Delete the sample code, paste the whole of `backend/Code.gs`, and click **Save**.
4. In the function list at the top choose **setup** and click **Run**. Allow the permissions Google asks for (it is your own script).
5. Go back to the sheet. You will see four tabs: **Staff, Progress, Attempts, Observations**. One sample login is added: code `MGR01`, PIN `1234` – change this PIN.

## Step 2 – Add the staff list

Fill the **Staff** tab, one row per person:

| Code | Name | Role | Outlet | PIN | Active |
| --- | --- | --- | --- | --- | --- |
| ST01 | Ramesh Kumar | Steward | Enjoy Restaurant | 4821 | Yes |
| CP01 | Sunil Patel | Captain | Enjoy Restaurant | 7305 | Yes |
| MGR01 | Restaurant Manager | Manager | Enjoy Restaurant | (new PIN) | Yes |

- **Role**: Steward, Captain or Manager. Anyone with Manager, Trainer or Admin in the role sees the Team dashboard.
- **PIN**: 4 digits, different for each person. Give it to the person privately.
- **Active**: set to `No` when someone leaves – their login stops working and they drop off the dashboard. Their history stays in the sheet.

## Step 3 – Publish the script as a web app (3 minutes)

1. In Apps Script click **Deploy > New deployment**.
2. Click the gear icon, choose **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**. (Staff log in with code + PIN inside the app; they do not need Google accounts.)
4. Click **Deploy** and copy the **Web app URL** (ends with `/exec`).

## Step 4 – Connect the app

Open `config.js` and paste the URL:

```js
window.APP_CONFIG = {
  apiUrl: "https://script.google.com/macros/s/XXXXXXXX/exec",
  outlet: "Enjoy Restaurant"
};
```

Upload the changed file to the website (GitHub). The login screen now asks for **Employee code + PIN**.

## Step 5 – Share with staff

1. Send the app link on the staff WhatsApp group.
2. Each person opens it in Chrome (Android) or Safari (iPhone) and logs in.
3. **Android:** Chrome menu > **Add to Home screen**. **iPhone:** Share > **Add to Home Screen**. It then opens like an app and works on weak Wi-Fi.

## How staff use it (simple flow)

Buttons and screen messages are in simple English. The lines staff say to guests are shown in Hinglish, and the voice speaks them in proper Hindi. Manager screens and the Google Sheet are in English.

1. **Login once:** Employee code, then the 4-digit PIN on a big number keypad, then **Login**. The phone remembers it.
2. **Intro:** 3 short screens with voice explain the rules the first time.
3. **Home:** one big **Start** button opens today's lesson.
4. **Lesson:** one dish per screen. The line plays by itself; staff repeat it out loud and tap **Next**.
5. **Quiz:** 3 answers per question. **Listen to question** reads the question and the 3 answers aloud. 8 of 10 correct = pass. Unlimited retries.
6. **Help** button on every main screen tells them, by voice, what to do there.

Tabs: **Learn**, **Menu**, **My Score**. Managers also get **Team**.

## Make the Hindi voice sound right (do this on every staff phone once)

The app uses the phone's own Hindi voice. If the phone has no Hindi voice, the lines will not play properly.

**Android**
1. Open **Settings** and search for **Text-to-speech**.
2. Set **Preferred engine** to **Speech Services by Google**.
3. Tap the gear icon next to it, open **Install voice data**, choose **Hindi (India)** and download it.
4. In the app, open **My Score > Test the voice**. It should say "Namaste" in Hindi and show the Hindi voice name.

**iPhone**
1. Open **Settings > Accessibility > Spoken Content > Voices > Hindi** and download a voice (for example Lekha).
2. Test it in the app with **My Score > Test the voice**.

## How the manager uses it

- **Team tab**: who has started, who is inactive for 3+ days, certification level, average score, and the 10 dishes the team gets wrong most. Use the weak dishes in the next huddle.
- **Huddle quiz**: 5 random questions on the manager's phone for the daily huddle. Tap "Show answer" after a staff member answers.
- **Floor observation**: during the final live-service check, tick the 8 selling behaviours. 7 of 8 = pass. Final Test + observation pass = **Gold**.
- The full records are always in the Google Sheet: **Attempts** has every quiz with score and missed dishes; **Progress** has one row per person.

## Certification levels

| Level | How it is earned |
| --- | --- |
| Trainee | Started the program |
| Bronze | Passed Test 1 (Day 6) and Test 2 (Day 12) |
| Silver | Passed the Final Test (Day 20) |
| Gold | Silver + floor observation passed (7 of 8) |

Pass mark for every lesson and test: **80%**. Steps unlock one at a time.

## Updating the menu

Prices, dish lines and photos live in `data.js`. When the menu changes, send the new menu or changes, and the data file can be rebuilt. Upload the new `data.js`; phones pick it up automatically the next time they open the app online.

## Points to confirm with the Chef before launch

The app teaches the menu as printed. Before staff training starts, the Chef should confirm the 14 points in the training doc ("Points to confirm before training starts"), especially honey in the two Vegan-marked dishes, Jain versions of dishes with onion or garlic, vegetarian cheese, and the number of shots in a Shooters order.
