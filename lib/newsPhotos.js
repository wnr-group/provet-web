// The news list is text only, so a story without photos of its own borrows the
// matching event's. An event's title is "Name - 12 December 2016"; its photos
// are filed under both the name and the date, as the two lists don't always
// word a name the same way. Shared by the News page and its admin editor.
const DATED = /^(.*?)\s*[-–]\s*(\d{1,2}\s+[A-Za-z]+\s+\d{4})$/;

// `items` are the Events page's cards.
export function eventPhotos(items = []) {
  const photos = {};
  for (const item of items) {
    const shots = [item?.image, ...(item?.images || [])].filter(Boolean);
    if (!shots.length) continue;
    const title = String(item.title || "").trim();
    const m = title.match(DATED);
    photos[(m ? m[1] : title).toLowerCase()] = shots;
    if (m) photos[m[2].toLowerCase()] = shots;
  }
  return photos;
}

// The borrowed photos for a story's heading, or none.
export function borrowedPhotos(heading, photos = {}) {
  const title = String(heading || "").trim();
  const m = title.match(DATED);
  return photos[(m ? m[1] : title).toLowerCase()] || (m && photos[m[2].toLowerCase()]) || [];
}
