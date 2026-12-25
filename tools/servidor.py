"""Servidor local de pruebas (solo 127.0.0.1). Sirve el juego y las pruebas, y guarda lo que ellas envían.
Uso: python tools/servidor.py [puerto]
  /                     el juego
  /prueba?js=nombre     el juego con tests/nombre.js agregado al final (varios separados por coma)
  /original?js=nombre   el juego original, sin tocar en disco, con esa prueba
  POST /guardar/ruta    escribe en salidas/ruta"""
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent))
import construir  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
ORIGINAL = RAIZ.parent / 'lautaro-joven-libertador' / 'index.html'
SALIDAS = RAIZ / 'salidas'


class Manejador(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def responder(self, cuerpo, tipo='text/html; charset=utf-8', codigo=200):
        self.send_response(codigo)
        self.send_header('Content-Type', tipo)
        self.send_header('Content-Length', str(len(cuerpo)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path in ('/', '/prueba', '/original'):
            pagina = ORIGINAL.read_text(encoding='utf-8') if u.path == '/original' else construir.armar()
            for n in [x for x in q.get('js', [''])[0].split(',') if x]:
                if not n.replace('_', '').isalnum():
                    return self.responder(b'nombre no valido', codigo=400)
                prueba = (RAIZ / 'tests' / f'{n}.js').read_text(encoding='utf-8')
                pagina = pagina.replace('</body>', '<script>\n' + prueba + '\n</script>\n</body>')
            return self.responder(pagina.encode('utf-8'))
        self.responder(b'no existe', codigo=404)

    def do_POST(self):
        destino = (SALIDAS / self.path.removeprefix('/guardar/')).resolve()
        if not self.path.startswith('/guardar/') or SALIDAS.resolve() not in destino.parents:
            return self.responder(b'no', codigo=400)
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_bytes(self.rfile.read(int(self.headers['Content-Length'])))
        self.responder(b'ok')


if __name__ == '__main__':
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8964
    ThreadingHTTPServer(('127.0.0.1', puerto), Manejador).serve_forever()
