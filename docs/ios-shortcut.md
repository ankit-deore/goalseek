# Building the shared iPhone Shortcut

GoalSeek users set up iPhone capture in two taps from **Settings → iPhone Shortcut**:

1. **Copy my iPhone key** makes a fresh personal key (any earlier iPhone key stops working) and copies it.
2. **Add the Shortcut** opens one shared iCloud link. iOS asks "Paste your GoalSeek key", the user pastes, and it's done.

The shared Shortcut never contains a key. iOS asks each person for theirs through an **Import Question** when they add it. Someone with an iPhone builds it once, using these steps, and puts its iCloud link in `integrations.iosShortcutUrl` in [`src/config/site.ts`](../src/config/site.ts).

> iPhones only import Shortcut files that Apple has signed, so the app can't generate a personalised `.shortcut` file per user. That's why setup goes through a shared iCloud link instead.

## Build it (about 10 minutes, on the iPhone)

1. Open **Shortcuts**, tap **+**. Name it **Save to GoalSeek**.
2. Tap the **ⓘ** (Details) button at the bottom:
   - Turn on **Show in Share Sheet**.
   - Set **Receive** to **URLs**, **Safari web pages** and **Text** only.
   - Set **If there's no input** to **Get Clipboard**.
3. Add the action **Text**. Type exactly: `paste-your-key-here`
4. Add the action **Get Contents of URL**:
   - URL: `https://goalseek.vercel.app/api/capture` (your live address)
   - Tap **Show More**. **Method:** `POST`
   - **Headers → Add new header:** key `Authorization`. For the value, type `Bearer ` (with the space), then tap the variable bar and insert **Text** (the output of step 3).
   - **Request Body:** `JSON`. **Add new field → Text**: key `text`, value **Shortcut Input**.
5. Add the action **Get Dictionary Value**: Get **Value** for key `message` in **Contents of URL**.
6. Add the action **Show Notification**, with the body set to **Dictionary Value**.
7. Open **ⓘ → Setup** (or **Import Questions** on older iOS), tap **Add Question**, and pick the text field from step 3. Question: `Paste your GoalSeek key (it was copied from GoalSeek Settings)`. Leave the default answer as `paste-your-key-here`.
8. Test it: in Safari, open any job page, tap **Share → Save to GoalSeek**. You should see "Saved to GoalSeek". (While you build, put your own key in step 3 to test, then change it back to `paste-your-key-here` **before sharing**.)
9. Before sharing, open **ⓘ → Details** once more and check that **Show in Share Sheet** is still on, with **URLs**, **Safari web pages** and **Text** ticked. This setting travels with the iCloud link, so if it's off here, it's off for everyone who adds the Shortcut. If you change it, share a fresh link: an iCloud link is a snapshot of the Shortcut at the moment you shared it.
10. Tap **Share → Copy iCloud Link** and paste that link into `integrations.iosShortcutUrl`.

If someone's Shortcut doesn't appear in the Share menu, they can fix it themselves. In **Shortcuts**, touch and hold **Save to GoalSeek**, choose **Details**, and turn on **Show in Share Sheet**. Settings shows this tip too.

The capture API always replies with a readable `message`, so the notification says what happened, such as "Saved to GoalSeek", "Already in GoalSeek" or "This GoalSeek key doesn't work any more…".
