# Aura New Tab — Theme & Widgets

A minimalist glassmorphism Chrome extension that transforms your new tab into a beautiful, customizable workspace with widgets, custom backgrounds, and smooth animations.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **Custom Backgrounds**
  - Curated gradient presets
  - Animated aurora effects
  - Upload custom images or videos
  - Support for image/video URLs
  - Adjustable blur and dim effects

- **Glassmorphism Design**
  - Modern frosted glass aesthetic
  - Smooth animations and transitions
  - Light/dark mode support
  - Multiple surface styles (floating, subtle, glass)

- **Widgets**
  - 🕐 Clock with analog/digital styles
  - 🔍 Multi-engine search bar (Google, DuckDuckGo, Bing, Perplexity, YouTube)
  - 🔗 Customizable quick links
  - ☁️ Live weather widget
  - 🌍 World clock
  - 📅 Calendar
  - ✅ Tasks & notes
  - ⏱️ Pomodoro focus timer
  - 🎯 Countdown milestones

- **Customization**
  - Drag & drop layout editor
  - 12 font options (Syne, Space Grotesk, Orbitron, etc.)
  - Custom accent colors
  - Multiple clock styles
  - Zen mode (hide all widgets)
  - Export/import settings

## 📦 Installation

### Method 1: Install from Chrome Web Store (Coming Soon)
_Extension will be available on the Chrome Web Store soon._

### Method 2: Manual Installation (Developer Mode)

1. **Download the extension**
   ```bash
   git clone https://github.com/tapwebs/aura-new-tab.git
   ```

2. **Open Chrome Extensions page**
   - Open Chrome browser
   - Navigate to `chrome://extensions/`
   - Or click menu (⋮) → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

4. **Load the extension**
   - Click "Load unpacked" button
   - Navigate to the cloned `aura-new-tab` folder
   - Select the folder and click "Select Folder"

5. **Done!**
   - Open a new tab to see your new customizable workspace
   - The extension icon should appear in your Chrome toolbar

## 🚀 Usage

### First Launch
When you first open a new tab, you'll see the default configuration with a gradient background and all widgets enabled.

### Customizing Your Experience

#### 1. **Open Settings**
   - Click the ⚙️ (settings) icon in the bottom-right corner
   - Or press `Ctrl + ,` (Cmd + , on Mac)

#### 2. **Choose a Crafted Theme**
   - Settings → Crafted themes
   - Select from pre-designed themes like:
     - Midnight Blue
     - Lavender Haze
     - Forest Mist
     - Warm Desert
     - Ocean Depth
     - And more...

#### 3. **Set Custom Background**
   - Settings → Background → Type
   - Options:
     - **Gradient**: Choose from curated presets
     - **Animated aurora**: Dynamic animated background
     - **Image**: Upload a local image or use URL
     - **Video**: Upload a video or use URL (supports .mp4, .webm)
     - **Solid**: Pick a solid color
   - Adjust blur, dim, and glass opacity sliders

#### 4. **Customize Appearance**
   - Settings → Theme & layout
   - Choose light/dark/auto theme
   - Select layout (Centered minimal / Compact dashboard)
   - Pick from 12 font options
   - Set custom font color and accent color

#### 5. **Manage Widgets**
   - Settings → Widgets
   - Toggle widgets on/off:
     - Clock & greeting
     - Search bar
     - Weather
     - Quick links
     - Notes & to-do
     - Calendar
     - Milestones countdown
     - World clock
     - Focus timer

#### 6. **Move & Resize Widgets**
   - Click the ⚡ (layout) icon in bottom-right corner
   - Drag widgets to reposition
   - Drag edges or corners to resize
   - Click "Done" when finished
   - Click "Reset layout" to restore default positions

### Widget-Specific Features

#### Search Bar
- Type to search or press `/` to focus
- Switch search engines from dropdown:
  - Google
  - DuckDuckGo
  - Bing
  - Perplexity
  - YouTube

#### Quick Links
- Click "+ Add bookmark" in settings
- Enter title and URL
- Edit by clicking on existing bookmarks
- Delete from the edit modal

#### Weather
- Auto-detects location by default
- Settings → Personalize → Weather city to set manually
- Choose Celsius or Fahrenheit
- Click refresh icon to update

#### World Clock
- Shows time for multiple cities
- Customize cities in settings

#### Tasks & Notes
- **To-Do Tab**: Add tasks, check off completed items
- **Notes Tab**: Free-form scratchpad
- All data stored locally in browser

#### Focus Timer (Pomodoro)
- Default: 25 min focus, 5 min break
- Customize durations in settings
- Tracks completed sessions
- Shows in top bar when active

#### Calendar
- Click "Calendar" pill in top bar
- Navigate months with ← →
- Current date highlighted

#### Milestones Countdown
- Add event name and date
- Shows days remaining
- Delete by clicking the event

### Zen Mode
- Click the 👁️ (eye) icon in bottom-right
- Hides all widgets for distraction-free view
- Click again to restore

### Backup & Restore
- Settings → Backup → Export JSON
  - Downloads all settings and data as JSON file
- Settings → Backup → Import JSON
  - Upload previously exported JSON to restore
- Settings → Backup → Reset
  - Resets everything to defaults

## ⌨️ Keyboard Shortcuts

- `/` - Focus search bar
- `Escape` - Close settings or modals
- `Ctrl + ,` (or `Cmd + ,`) - Open settings

## 🛠️ Development

### Project Structure
```
aura-new-tab/
├── manifest.json          # Extension manifest
├── newtab.html           # Main HTML structure
├── icons/                # Extension icons
├── styles/
│   └── theme.css         # All styles and CSS variables
├── js/
│   ├── app.js           # Main app orchestration
│   ├── background.js     # Service worker
│   ├── storage.js        # Storage utilities
│   ├── settings.js       # Settings UI logic
│   ├── themes.js         # Theme presets
│   ├── layout-editor.js  # Drag & resize logic
│   ├── media-db.js       # IndexedDB for media
│   └── widgets/
│       ├── clock.js
│       ├── search.js
│       ├── weather.js
│       ├── links.js
│       ├── tasks.js
│       ├── calendar.js
│       ├── countdown.js
│       ├── worldclock.js
│       └── pomodoro.js
└── docs/                 # Documentation
```

### Technologies Used
- **Vanilla JavaScript** (ES6 modules)
- **CSS Custom Properties** for theming
- **Chrome Storage API** for persistence
- **IndexedDB** for media storage
- **Canvas API** for animated backgrounds
- **Geolocation API** for weather
- **OpenWeatherMap API** for weather data

### Local Development
1. Make changes to source files
2. Go to `chrome://extensions/`
3. Click reload (🔄) icon on the extension card
4. Open new tab to see changes

### Build & Test
No build process required. The extension runs directly from source files.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Known Issues

- Video backgrounds may impact performance on lower-end devices
- Weather API requires internet connection
- Local images/videos stored in IndexedDB (browser storage limits apply)

## 🗺️ Roadmap

- [ ] Firefox support
- [ ] Edge support
- [ ] Chrome Web Store listing
- [ ] More widget options (crypto prices, stocks, RSS feeds)
- [ ] Import from other new tab extensions
- [ ] Mobile companion app
- [ ] Sync across devices

## 💡 Credits

- Weather data from [OpenWeatherMap](https://openweathermap.org/)
- Icons from [Lucide](https://lucide.dev/)
- Fonts from [Google Fonts](https://fonts.google.com/)

## 📧 Support

For issues, questions, or suggestions:
- Open an issue on [GitHub](https://github.com/tapwebs/aura-new-tab/issues)
- Contact: [your-email@example.com]

---

Made with ❤️ by [TapWebs](https://github.com/tapwebs)
