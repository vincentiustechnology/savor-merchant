export const rp = (n: number) => 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pad = (n: number) => String(n).padStart(2, '0');
const wib = (d: string | Date) => new Date(new Date(d).getTime() + 7 * 3600e3); // semua waktu ditampilkan dalam WIB
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const hhmm = (d: string | Date) => { const w = wib(d); return `${pad(w.getUTCHours())}.${pad(w.getUTCMinutes())}`; };
export const dmy = (d: string | Date) => { const w = wib(d); return `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]} ${w.getUTCFullYear()}`; };
export const dmyHm = (d: string | Date) => `${dmy(d)} · ${hhmm(d)}`;
export const todayLong = () => { const w = wib(new Date()); return `${DAYS[w.getUTCDay()]}, ${w.getUTCDate()} ${MONTHS_LONG[w.getUTCMonth()]} ${w.getUTCFullYear()}`; };
export const greeting = () => { const h = wib(new Date()).getUTCHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
export const itemsText = (items: { name: string; qty: number }[]) => items.map(i => `${i.qty}× ${i.name}`).join(' · ');
export const firstName = (s: string) => s.trim().split(/\s+/)[0];
