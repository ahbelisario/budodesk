/**
 * 0008 · Más colores del dojo (Ajustes → Apariencia)
 *
 *  - color_bg / color_text: fondo de la app y color de letra (NULL = automático según el fondo)
 *  - color_nav / color_nav_text: barra lateral (web) y barra superior (celular) y su letra
 * color_primary sigue siendo el de botones y resaltados. color_secondary/color_accent ya no se usan.
 */
exports.up = async (db, h) => {
  await h.addColumnIfMissing('dojos', 'color_bg', "CHAR(7) NULL COMMENT 'fondo de la app' AFTER `color_accent`");
  await h.addColumnIfMissing('dojos', 'color_text', "CHAR(7) NULL COMMENT 'letra sobre el fondo; NULL = automático' AFTER `color_bg`");
  await h.addColumnIfMissing('dojos', 'color_nav', "CHAR(7) NULL COMMENT 'barra lateral y barra superior' AFTER `color_text`");
  await h.addColumnIfMissing('dojos', 'color_nav_text', "CHAR(7) NULL COMMENT 'letra del menú; NULL = automático' AFTER `color_nav`");
};
