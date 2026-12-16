# CloudAttendance

CloudAttendance is a browser-based attendance demo. Its current mode stores demo data in the browser's LocalStorage; the `server/` directory is reserved for a future API and is not needed to run the demo.

## Project structure

```text
CloudAttendance/
|-- index.html                 Dashboard entry point
|-- login.html                 Login entry point
|-- css/
|   `-- style.css               Application styles
|-- js/
|   |-- config.js               App settings and storage keys
|   |-- data.js                 Fictional demo seed data
|   |-- storage.js              LocalStorage persistence and business logic
|   `-- app.js                  Dashboard rendering and interactions
|-- docs/
|   `-- AWS-ARCHITECTURE.md     Future AWS deployment design
`-- server/                     Reserved for a future backend
```

## Run locally

From the project root, start Python's built-in static file server:

```powershell
py -m http.server 8000
```

Open <http://localhost:8000/login.html>. Stop the server with `Ctrl+C`.

There is no build step or backend requirement for demo mode. Chart.js and some fonts and profile images load from external CDNs, so those assets need an internet connection.

## Demo accounts

| Role | Login | Password |
| --- | --- | --- |
| Faculty | `prof.sharma@apex.edu` | `faculty123` |
| Student | `aditi.rao@apex.edu` or `21CS042` | `student123` |

These credentials and the client-side login are for demonstration only, not production authentication.