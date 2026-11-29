export const C = {
  bg: '#FDFCF7', primary: '#1F6B47', dark: '#14532D', soft: '#E4F2E8',
  orange: '#F59A47', orangeSoft: '#FDEBD9', text: '#1B2B22', muted: '#6B7B72',
  border: '#E6E8E1', white: '#FFFFFF', red: '#B23F35', cream: '#F4EDDC',
};
export const F = { r: 'Poppins_400Regular', s: 'Poppins_600SemiBold', b: 'Poppins_700Bold' };
export const rp = (n: number) => 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
