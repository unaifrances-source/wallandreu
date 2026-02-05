# Cómo compartir SantAndreuPop para pruebas

Como la aplicación se está ejecutando en tu ordenador local, para que otras personas puedan probarla en sus móviles sin publicarla oficialmente, tienes estas opciones:

## 1. Usar Ngrok (La más fácil y rápida) 🚀
Ngrok crea un túnel seguro desde tu ordenador a internet.

1.  Descarga **Ngrok** (ngrok.com)
2.  Abre una terminal y escribe:
    ```bash
    ngrok http 8000
    ```
    *(Asegúrate de que tu servidor de Python/FastAPI esté funcionando en el puerto 8000)*
3.  Ngrok te dará una URL (ej: `https://abcd-123.ngrok.io`).
4.  **¡Envía esa URL por WhatsApp!** Cualquier persona con ese link podrá entrar a la app desde su móvil.

## 2. Usar tu red Wi-Fi Local 🏠
Si la gente que va a probarla está en tu misma red Wi-Fi:

1.  Busca tu dirección IP local (en Windows escribe `ipconfig` en la terminal, ej: `192.168.1.45`).
2.  Asegúrate de que el servidor acepte conexiones externas ejecutándolo así:
    ```bash
    uvicorn main:app --host 0.0.0.0 --port 8000
    ```
3.  Diles que entren en el navegador de su móvil a: `http://TU_IP:8000`.

## 3. Instalar como "App" 📱
Una vez que abran el link en su móvil (Chrome para Android o Safari para iPhone):
1.  Busca la opción **"Añadir a la pantalla de inicio"**.
2.  ¡Listo! Aparecerá el icono de **SantAndreuPop** como si fuera una app instalada de la App Store.
