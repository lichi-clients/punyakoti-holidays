// Editable website content, grouped for the admin "Website Content" screen.
module.exports = [
  { title: 'Business details', fields: [
    { key: 'business_name', label: 'Business name' },
    { key: 'tagline', label: 'Tagline', help: 'Shown in the browser tab and Google results.' },
    { key: 'slogan', label: 'Slogan', help: 'The handwritten line, e.g. "Travel Beyond Boundaries".' },
    { key: 'phone', label: 'Phone number (display)' },
    { key: 'phone2', label: 'Second phone number (optional)' },
    { key: 'whatsapp', label: 'WhatsApp number', help: 'Country code + number, digits only. e.g. 917026996674' },
    { key: 'email', label: 'Email (optional)' },
    { key: 'address', label: 'Address', type: 'textarea' },
    { key: 'hours', label: 'Office / booking hours (optional)', type: 'textarea', help: 'One line per row, e.g. "Bookings: 24 × 7". Leave empty to hide.' },
    { key: 'map_link', label: 'Google Maps link', help: 'Used for the "Get directions" buttons.' },
    { key: 'map_embed', label: 'Map location for the contact page', help: 'Latitude,longitude (e.g. 12.2694586,76.6295767) or a search text.' },
  ] },
  { title: 'Home page', fields: [
    { key: 'announcement', label: 'Top announcement bar', help: 'Leave empty to hide.' },
    { key: 'hero_title', label: 'Headline', help: 'Text after the first full stop is shown in handwriting style.' },
    { key: 'hero_subtitle', label: 'Text under the headline', type: 'textarea' },
    { key: 'hero_image', label: 'Main photo', type: 'image' },
    { key: 'hero_image2', label: 'Second photo', type: 'image' },
    { key: 'hero_image3', label: 'Third photo', type: 'image' },
  ] },
  { title: 'About section', fields: [
    { key: 'about_title', label: 'About headline' },
    { key: 'about_text', label: 'About text', type: 'textarea', help: 'Blank line = new paragraph.' },
  ] },
  { title: 'Ratings & social links', fields: [
    { key: 'google_rating', label: 'Google rating (optional)', help: 'e.g. 4.9 — leave empty to hide the rating badge.' },
    { key: 'google_reviews', label: 'Number of Google reviews (optional)' },
    { key: 'instagram', label: 'Instagram URL' },
    { key: 'facebook', label: 'Facebook URL' },
    { key: 'youtube', label: 'YouTube URL' },
  ] },
];
