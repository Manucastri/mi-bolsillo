# Mi Bolsillo

Aplicación web personal de finanzas, en español y COP. Diseñada para funcionar en computador y celular.

## Archivos
- `index.html`: estructura de la aplicación.
- `styles.css`: diseño azul pastel y amarillo suave.
- `app.js`: lógica de la aplicación.
- `supabase-schema.sql`: tablas y políticas privadas de Supabase.
- `supabase-config.example.js`: plantilla de conexión.

## 1. Crear la base de datos en Supabase
1. Entra a https://supabase.com/ y crea un proyecto.
2. Abre **SQL Editor** y ejecuta todo el contenido de `supabase-schema.sql`.
3. Ve a **Project Settings > API** y copia el Project URL y la anon/public key.

## 2. Conectar la aplicación
1. Duplica `supabase-config.example.js` y nombra la copia `supabase-config.js`.
2. Abre `supabase-config.js` y reemplaza los dos textos de ejemplo:
   - `SUPABASE_URL`: tu Project URL.
   - `SUPABASE_ANON_KEY`: tu anon/public key.
3. Guarda el archivo.

La anon/public key está diseñada para usarse en el navegador. La seguridad depende de las políticas RLS incluidas en el SQL. Nunca pegues una `service_role` key en este proyecto ni la publiques en GitHub.

## 3. Probar localmente
Como la aplicación usa módulos JavaScript, ábrela mediante un servidor local (no haciendo doble clic en `index.html`). Una opción sencilla es instalar la extensión **Live Server** en Visual Studio Code y seleccionar **Open with Live Server**.

## 4. Publicar en GitHub Pages
1. Crea un repositorio nuevo llamado `mi-bolsillo`.
2. Sube los archivos de este proyecto, incluyendo `supabase-config.js`.
3. En GitHub abre **Settings > Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Elige `main` y `/ (root)`, y guarda.
6. Espera a que GitHub Pages publique la dirección.

Configura también en Supabase > Authentication > URL Configuration la URL de GitHub Pages como Site URL y Redirect URL.

## Notas de esta primera versión
- Los ingresos y gastos se registran como movimientos; los pendientes no se descuentan del saldo disponible.
- Los gastos fijos se guardan como compromisos recurrentes y se pueden pausar o reactivar. No se duplican automáticamente como movimientos pagados.
- Los aportes a metas se registran en el saldo de la meta; no se cuentan como gasto de consumo.
- El evaluador ofrece una orientación basada en necesidad y frecuencia de uso, no una recomendación financiera profesional.
- No introduzcas datos financieros reales hasta que hayas configurado y probado correctamente tu proyecto privado de Supabase.
