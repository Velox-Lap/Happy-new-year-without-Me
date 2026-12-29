# Customization Guide — NEW YEAR.EXE 2027

Most personal content is centralized in js/config.js. You do not need to edit the HTML to change names, wishes, letter text, archive entries or mission descriptions.

## 1. Change the recipient and year

At the top of js/config.js:

    export const SITE_CONFIG = {
      creator: "VELOX",
      recipient: "หย่งหยี",
      targetYear: 2027,
      timezone: "Asia/Bangkok",
      targetISO: "2026-12-31T17:00:00.000Z",
      // ...
    };

The target ISO timestamp is the exact instant for midnight in Bangkok. For a different target, convert the desired local time to UTC and update targetISO. The visible date labels in index.html should also be updated if the year changes.

## 2. Edit hero copy

Change the hero object's eyebrow, title and subtitle. The primary visible hero copy is in index.html so you can edit its Thai and English paragraphs directly.

## 3. Edit the letter

Update letter.greeting, letter.paragraphs and letter.signature in js/config.js.

    letter: {
      greeting: "ถึงหย่งหยี",
      paragraphs: [
        "ย่อหน้าแรกของจดหมาย",
        "ย่อหน้าที่สอง",
        "ข้อความปิดท้าย"
      ],
      signature: "From, VELOX"
    }

Each array entry becomes a paragraph. The open-letter action types the text; SHOW ALL TEXT skips the animation.

## 4. Add real memories

The archive is deliberately empty until you add memories you know are true. Add objects to the memories array:

    memories: [
      {
        date: "DD MMM 2026",
        title: "Memory title",
        description: "A short, accurate description.",
        category: "IMPORTANT MOMENT",
        note: "Optional personal note.",
        image: "./assets/images/memories/your-photo.jpg",
        imageAlt: "A brief description of the photograph"
      }
    ]

Only date, title, description and category are needed. note, image and imageAlt are optional. Put photos in assets/images/memories/ and use a relative path. Add only photos you have permission to share with the recipient. If there are no entries, the page displays an intentional empty state instead of fake memories.

## 5. Edit the wishes

Each wish has id, number, title, text and an optional one-character symbol. Add, remove or rewrite entries in wishes. The cards expand when selected.

## 6. Change the 2027 mission board

Edit the missions array. Every mission needs a unique id, number, title, description and action. Checkmarks are stored in the visitor's browser and are not uploaded. Changing an ID creates a new checklist item.

## 7. Change the surprise message

Edit surprise.finalMessage and surprise.thaiMessage. The current interaction asks the visitor to select all three constellation points; after all three are selected, the configured message is revealed. This is an interface interaction, not authentication or encryption.

## 8. Change colors

Edit the CSS variables at the top of css/main.css:

    :root {
      --void: #080b12;
      --navy: #0d1424;
      --midnight: #14213a;
      --blue: #4b8dff;
      --cyan: #59e1ff;
      --white: #edf3ff;
      --muted: #8996ac;
      --gold: #d8bc82;
      --violet: #927bff;
    }

These variables feed the backgrounds, borders, text, highlights and ambient lighting.

## 9. Sound and volume

Sound is off by default. The header speaker button enables or disables optional generated interface tones. The range control beside it adjusts volume on wider screens. No audio file or copyrighted song is bundled. To remove sound controls entirely, remove the sound button and volume label from index.html; the site remains fully usable.

## 10. Disable or reduce animation

The site already respects the operating system's prefers-reduced-motion setting. To remove the particle background completely, remove the particle-canvas element and the initializeParticles() call in js/main.js.

## 11. Local storage

Mission checkmarks use the key new-year-exe-2027:v1. The code validates stored data and resets malformed values safely. The Reset Checklist button clears mission completion state for this browser only.

## 12. Publish with GitHub Pages

1. Open the repository's Settings → Pages.
2. Under Build and deployment, choose GitHub Actions as the source.
3. Push changes to main or manually run the Deploy GitHub Pages workflow from the Actions tab.
4. Open the Pages URL shown in the workflow deployment result.

No environment variables or API secrets are required.
