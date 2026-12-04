import { extractHashtags, isValidHashtag, normalizeHashtag } from './hashtag.util';

describe('normalizeHashtag', () => {
  it('quita el #, pasa a minúsculas y elimina tildes', () => {
    expect(normalizeHashtag('#Cólicos')).toBe('colicos');
    expect(normalizeHashtag('  ##SUEÑO ')).toBe('sueno');
    expect(normalizeHashtag('Lactancia_Materna')).toBe('lactancia_materna');
  });

  it('descarta los caracteres no permitidos', () => {
    expect(normalizeHashtag('#baby-led!')).toBe('babyled');
    expect(normalizeHashtag('#')).toBe('');
  });
});

describe('isValidHashtag', () => {
  it('exige al menos una letra y como máximo 30 caracteres', () => {
    expect(isValidHashtag('porteo')).toBe(true);
    expect(isValidHashtag('2024')).toBe(false);
    expect(isValidHashtag('')).toBe(false);
    expect(isValidHashtag('a'.repeat(30))).toBe(true);
    expect(isValidHashtag('a'.repeat(31))).toBe(false);
  });
});

describe('extractHashtags', () => {
  it('extrae los hashtags del texto normalizados, en orden y sin repetir', () => {
    expect(extractHashtags('Hola #Porteo y #cólicos. Otra vez #porteo, #Colicos')).toEqual(['porteo', 'colicos']);
  });

  it('reconoce hashtags al inicio, tras salto de línea o puntuación', () => {
    expect(extractHashtags('#inicio\n#linea (#parentesis)')).toEqual(['inicio', 'linea', 'parentesis']);
  });

  it('corta el hashtag en el primer carácter no válido', () => {
    expect(extractHashtags('#baby-led weaning #sueño!')).toEqual(['baby', 'sueno']);
  });

  it('ignora # pegados a una palabra o a otro #', () => {
    expect(extractHashtags('correo@web#tag y #uno#dos')).toEqual(['uno']);
  });

  it('ignora hashtags solo numéricos o demasiado largos', () => {
    expect(extractHashtags(`#2024 #${'a'.repeat(31)} #ok`)).toEqual(['ok']);
  });

  it('guarda como máximo 5 hashtags', () => {
    expect(extractHashtags('#a1 #b2 #c3 #d4 #e5 #f6')).toEqual(['a1', 'b2', 'c3', 'd4', 'e5']);
  });

  it('devuelve una lista vacía si no hay hashtags', () => {
    expect(extractHashtags('Sin etiquetas, solo texto # suelto')).toEqual([]);
  });
});
