# El Árbol de las Cartas

Un árbol navideño con nieve, luces y cartas colgadas de las ramas. Toca un sobre para ver cómo se abre y leer el mensaje. La página funciona con HTML, CSS y JavaScript y se puede publicar en GitHub Pages.

## Probar la página

Extrae el ZIP y abre `index.html` en el navegador. Prueba un sobre y el botón **Dejar una carta**. Elige un color de la paleta o pulsa **Elegir otro color** para personalizarlo. En modo prueba hay cartas de ejemplo y las nuevas se guardan en ese navegador. Si tu navegador bloquea el almacenamiento al abrir archivos, ejecuta `python -m http.server 8000` en esta carpeta y abre `http://localhost:8000`.

## Activar las cartas compartidas

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard) con el plan Free. Mantén la Data API activada.
2. En **SQL Editor**, abre una consulta nueva, pega el contenido completo de `supabase.sql` y pulsa **Run** una vez. Esto crea la tabla y sus permisos.
3. En el proyecto, abre **Connect** y copia la URL del proyecto y la clave **Publishable** (empieza por `sb_publishable_`). Pega ambas en los campos de `config.js`. Usa únicamente esa clave pública. Guarda las claves de base de datos, `service_role` y `sb_secret_` fuera del sitio y del repositorio.
4. En **Table Editor → cartas**, cambia `aprobada` a `true` en cada carta que quieras publicar. Elimina la fila si prefieres retirarla. El formulario acepta cartas sin cuenta y las guarda como pendientes.
5. Prueba un envío en una ventana. Verifica que la carta está pendiente en Supabase y que no sale en la página. Apruébala y recarga la página desde otro navegador para comprobar que aparece.

Si creaste la tabla con una versión anterior, ejecuta `supabase-colores.sql` en **SQL Editor** antes de subir la página actualizada. Así podrás guardar colores personalizados y conservar las cartas anteriores.

## Publicar en GitHub Pages

1. Crea un repositorio público, por ejemplo `arbol-de-cartas`.
2. Sube el contenido de la carpeta a la raíz del repositorio, incluyendo la carpeta `assets`. El archivo `index.html` debe quedar en la raíz.
3. En **Settings → Pages**, elige **Deploy from a branch**, selecciona **main** y **/(root)**, y guarda.
4. Abre la dirección que muestra GitHub Pages, normalmente `https://TU-USUARIO.github.io/arbol-de-cartas/`, y repite la prueba desde el sitio publicado.

El árbol muestra hasta doce sobres a la vez. Usa las flechas bajo el árbol para ver los demás sobres colgados. Usa **Pausar animaciones** en la parte superior para detener el movimiento. La página respeta la preferencia de movimiento reducido del sistema.

Si la base de datos gratuita se pausa por inactividad, reactívala desde el panel de Supabase para recuperar los envíos y la lectura. Los visitantes verán los cambios al recargar la página.

[Documentación de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Claves de Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
