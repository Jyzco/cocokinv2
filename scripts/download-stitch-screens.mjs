import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const screens = [
  {
    order: 1,
    id: "c430d68699c246808a82a6f9e59fd390",
    title: "CocokIn - Beranda Explore Feed",
    slug: "01_beranda_explore_feed",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1VcETYAMPqWUYnC9sPeB-kB6c5ecoVD7r2sWSQ4P_LBgfM0158nZILhCZSMQNnUZWu9BAJ5rf7vxQWBffO4bUTC9vB50vYFk0fw2aus9EdW-t2tUrnanl2cHgE_8-y53nCw8J2Apt3aDqNcdl2A_y0chIwzps12TgiV7k7G9bWdc4DlvTguppkZYtjEU2z2sRltgAtQb3ofUoWWFFrdua5FDjW4nZJ51IZ-Bf6hLCXsxBA592ahC-YEl1w",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0Yzk0MDdiYTgwMzM4NWMxN2I3MjlmMGI3EgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 2498,
    theme: "light"
  },
  {
    order: 2,
    id: "c24be06386114f35899644a1b92f3f72",
    title: "CocokIn - Smart Filter Modal Drawer",
    slug: "02_smart_filter_modal",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1UJV1XdPThclljzr57ZahJ1D6XfuDUuYgk8oYmJ03gAVcAB6EOSkvaSRMYI7-XiSFD8SJkQ2WlFqoUvTLZola7bxbXV22JXgCYdp_vuxBwjqY1JFW-73vJMqU3XUySaBX5s1jgVyT3blnWfRB42BvzvvQ7Ra9Rjd0JJsnZCaUKLzxWTueGZQf4nsJkvoW9dYHDRwuUuJEDZsaoHokCbmbjIoVdqNppfwTTNtubM2sP6ky-gIFaIpZl-lCE",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0YzhhMGI0ZTUwN2M0ZTJjODVjMDg2YWE3EgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 1768,
    theme: "light"
  },
  {
    order: 3,
    id: "69411aee16ba4834b2a513049a99c2ba",
    title: "CocokIn - Place Detail View",
    slug: "03_place_detail_view",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1Vt7xLEegIq6CkmfNB5fqGnfUGKchqTfVnsFE8kmgqk_vARMn8ET8KBx2irjJUZXEMEZ7-F8Lg9JZl3FgMveuCuQEMTe9hp5Dwa9Jftl77aNG-W0hcvmaUhLihfF8J41ZBUFw9AndTdz7at53Mibsw3ROUq6Mc97lffpEp0e8xI9gYRSV1RJI5nZD0Gz0wIwE5lksIpSFuNzFyz1wNzCvOTlBArcLu25KZ5xRgK7OioJXeyITP6NZzmaQ",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0YzhjZjU4ZWEwMWE2MTFmOGFkMDIxZWU3EgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 4006,
    theme: "light"
  },
  {
    order: 4,
    id: "4b605eb39ef64f7790e19f4d604ea4cf",
    title: "CocokIn - Rencana & Favorit Screen",
    slug: "04_rencana_dan_favorit",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1UZts6py3fgeVESxzmVWa2mw75L8xhXlVwqshaUebrrxgM--DPljTUWw3y56jGGizox1WwVAZ6xUe9vahSV4queifW5_7dmp-MzV-VJ29TUH0qgGE7fc7ydUeV9L5SWIZXwxEn_yf8L6WzSUOt1sLPrfMbch8CqhzZOKw1hgrxzPDbmuyE9MC5y-5OeOKS8zWdJhatvUulqeqOehc2HH9BnZWItTv02yp9WuYsQ1y4ZlRL5TM16481DYKA",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0YzkxNGUyMzkwMjJkNGZhYWM5MzgxY2RhEgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 812,
    height: 2626,
    theme: "light"
  },
  {
    order: 5,
    id: "8b1725acd5e8459aa0dcddebd3191deb",
    title: "CocokIn - Kelola Tempat (Owner & Admin)",
    slug: "05_kelola_tempat_owner_admin",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1W04axRxM5oi61JOBsuAVZNoYtkrYrB_AJMMiuLyoC_sR08misRGP2OKEApwnO8gMkLU8aX1IPlCF9WnmiQiejpaORz6q-34H13bBByU3nGuOPfdKpDbcDBlewC-7--aunejjGxTYKQUf9Dm-hUfgNW5IRWVxSiTedOl3DMkjQ-XAWyWPCbc7IkXfWeA7vYp1ETHiWei02cSFyNcyC0s1gFuSigOoYImMHs1YDHArb-Ys56AIDFWljkip8",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0YzhlYjFiMjQwMjJkNGZhYWM5MzgxY2RhEgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 2414,
    theme: "light"
  },
  {
    order: 6,
    id: "c537a234f445498a892ffeb07b21a93b",
    title: "CocokIn - Beranda Explore Feed (OLED Dark)",
    slug: "06_beranda_explore_oled_dark",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1XDx0K5KkM8YLuYQ6w1iOuF5h9KA9lNcP4ubOSRh6SpHhivtNdrGA1v22CW4sfPBm3wNHxikHaUuReHsJzfsBscdiMnvcthA_qtkZmoQL1_JdPZJFwmCTdeFDe96lUwuGGmOM1Ja96GU5Z4vhtkfFMNal8EPckVx5lpguuwt_pluZdgMWWi_xcsMwwnp0muc5xzRwhpXM5i9UusbR3PQr2BF0zea3Gas767xjXlf1g-dYv75YyqWNxDpac",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0Y2U4YzA5YmQwNzNhY2YyM2RjMDA5NTE3EgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 2166,
    theme: "dark"
  },
  {
    order: 7,
    id: "a51d4efafb3c488cb356287dd47e9aa2",
    title: "CocokIn - Place Detail View (OLED Dark)",
    slug: "07_place_detail_oled_dark",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1VgWHgy-3opc3XBbNj9dXx4GvXEmDtMs2zcyqnzBuIhWq8kIojBes202dUeptE7RlI_XmIxu7EsFzx8y6rz7ReZlJxK1zKG7C0EsHJOAGc07HmLgRfuAxov7-MkQScV3nB47GEvqOp_ybAGG1gj32mlob8bsTXMY-xbcnihUbgvhKgPorr2AmNobtBJVzKQfwVUHca5huoeYNHctWK5i6pjsv5WT0WXEmMK2pXeeznA3Az64omgvklVRaQ",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0Y2Y0ODI2NGUwMzc0OTkwMDQwMTdhODRkEgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 3710,
    theme: "dark"
  },
  {
    order: 8,
    id: "b20e074d2b93492888995bfe05040c5d",
    title: "CocokIn - Smart Filter Modal Drawer (OLED Dark)",
    slug: "08_smart_filter_oled_dark",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1WwUwMpBxmXhBwuT1nP_LMhQe4ppMX4bhOUfxH5MHKJV83ztOW_gkoKalPbEhmtwBNeSySosbO4BRV0zZ7UGCN9FLnHEPSx6x_AIvTMkoL7RU7rbLF5BVsE3JYPIf9McYTS2nfjb7-CTcVIPBwCUL2QbPToI8T4LAglO2crsj1VYl614n2q3t67PR8ACdeS0QPmYJUp5UZgg9QxvfFfD2oto0vS1herC_8LqYftsTqnWiMOPPjpyNBGN44",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0Y2VhOTk4ZTQwMmE5OWZhODE1MTkxOWUwEgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 1768,
    theme: "dark"
  },
  {
    order: 9,
    id: "1923ad50c83643f981ef8c04eab103af",
    title: "CocokIn - Rencana & Favorit Screen (OLED Dark)",
    slug: "09_rencana_dan_favorit_oled_dark",
    screenshotUrl: "https://lh3.googleusercontent.com/aida/AEtjO1UZJXQshhFMnrR0Yq7iugnVDTiTT0lNbLJBAWHXhzZfRHCCoaPQ96hqwxHFsk_mIIQ7R635Tdy_rA6TPMfGOtZOM-W2alwMeQXIqOPUrCXbP4Pg89K5aKZUH2fhfq2mvADlIHGyHSyO2p3KE9miysUDjeABacoldJojn-N5JrO9UftWXqq3RTUPxFtjdhurpGTQ-T6QuEnHdBbXvUN6nyN4mbKbVJPw_vurkB6HX0TYS2F_b3Ot25v8Hcw",
    htmlUrl: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAwMDY1ZDI0Y2YzMjlhOTcwMjJkNjdmMGU3MjczNDg4EgsSBxDY3-L3rB0YAZIBIwoKcHJvamVjdF9pZBIVQhM3NTEzNDc3NDIzMDgzNTM0MzU2&filename=&opi=89354086",
    width: 780,
    height: 2472,
    theme: "dark"
  }
];

const stitchKitDir = path.join(rootDir, 'stitch-kit');
const screensDir = path.join(stitchKitDir, 'screens');
const publicStitchDir = path.join(rootDir, 'public', 'stitch');

fs.mkdirSync(screensDir, { recursive: true });
fs.mkdirSync(publicStitchDir, { recursive: true });

async function downloadBuffer(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function downloadText(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return await res.text();
}

async function run() {
  console.log(`Starting download for ${screens.length} Stitch screens...`);
  const results = [];

  for (const s of screens) {
    console.log(`\n[${s.order}/9] Downloading: ${s.title} (${s.id})`);
    const screenFolder = path.join(screensDir, s.slug);
    fs.mkdirSync(screenFolder, { recursive: true });

    // Download screenshot image
    const imagePath = path.join(screenFolder, 'screenshot.png');
    const publicImagePath = path.join(publicStitchDir, `${s.slug}.png`);
    try {
      console.log(`  - Fetching screenshot...`);
      const imgBuffer = await downloadBuffer(s.screenshotUrl);
      fs.writeFileSync(imagePath, imgBuffer);
      fs.writeFileSync(publicImagePath, imgBuffer);
      console.log(`    Saved: ${imagePath} (${(imgBuffer.length / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.error(`    Error fetching screenshot:`, err.message);
    }

    // Download HTML code
    const htmlPath = path.join(screenFolder, 'screen.html');
    try {
      console.log(`  - Fetching HTML code...`);
      const htmlText = await downloadText(s.htmlUrl);
      fs.writeFileSync(htmlPath, htmlText, 'utf-8');
      console.log(`    Saved: ${htmlPath} (${(htmlText.length / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.error(`    Error fetching HTML:`, err.message);
    }

    results.push({
      ...s,
      localScreenshot: path.relative(rootDir, imagePath).replace(/\\/g, '/'),
      publicScreenshot: `/stitch/${s.slug}.png`,
      localHtml: path.relative(rootDir, htmlPath).replace(/\\/g, '/')
    });
  }

  const manifestPath = path.join(stitchKitDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    project: {
      id: "7513477423083534356",
      title: "CocokIn App UI Kit"
    },
    screens: results
  }, null, 2));

  console.log(`\nManifest written to: ${manifestPath}`);
  console.log(`All screens downloaded successfully!`);
}

run().catch((err) => {
  console.error('Fatal error during download:', err);
  process.exit(1);
});
