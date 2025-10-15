# Créer la fenêtre de l'application
import threading
import uvicorn
import sys
import time
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import webview

# Importer l'application FastAPI
sys.path.append(str(Path(__file__).parent / "backend"))
from main import app as fastapi_app

# Chemin vers les fichiers du frontend buildés
frontend_dist = Path(__file__).parent / "frontend" / "dist"

# Servir les fichiers statiques et l'index.html
if frontend_dist.exists():
    # Servir les assets (JS, CSS, etc.)
    fastapi_app.mount("/assets", StaticFiles(directory=str(frontend_dist / "assets")), name="assets")
    
    # Route pour servir index.html à la racine
    @fastapi_app.get("/")
    async def serve_frontend():
        return FileResponse(str(frontend_dist / "index.html"))
    
    # Route catch-all pour le routing React (SPA)
    @fastapi_app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Si c'est une route API, ne pas intercepter
        if full_path.startswith("api/"):
            return {"error": "Not found"}
        
        file_path = frontend_dist / full_path
        if file_path.exists() and file_path.is_file():
            return FileResponse(str(file_path))
        
        # Sinon, servir index.html pour le routing React
        return FileResponse(str(frontend_dist / "index.html"))
else:
    print(f"ERREUR: Le dossier {frontend_dist} n'existe pas!")
    print("Veuillez builder le frontend avec: cd frontend && npm run build")

def start_backend():
    """Démarre le serveur FastAPI dans un thread séparé"""
    uvicorn.run(fastapi_app, host="127.0.0.1", port=8000, log_level="error")

def main():
    # Vérifier que le frontend est buildé
    if not frontend_dist.exists():
        print("\n" + "="*60)
        print("ERREUR: Frontend non buildé!")
        print("="*60)
        print("\nVeuillez exécuter ces commandes:")
        print("  cd frontend")
        print("  npm install")
        print("  npm run build")
        print("  cd ..")
        print("  python app.py")
        print("\n" + "="*60)
        sys.exit(1)
    
    # Démarrer le backend dans un thread séparé
    backend_thread = threading.Thread(target=start_backend, daemon=True)
    backend_thread.start()
    
    # Attendre que le serveur soit prêt
    print("Démarrage du serveur backend...")
    time.sleep(2)
    
    # Créer la fenêtre de l'application
    print("Lancement de l'application...")
    window = webview.create_window(
        '🐟 Gestion de Poissonnerie',
        'http://127.0.0.1:8000',
        width=1366,
        height=950,
        resizable=True,
        background_color='#FFFFFF'
    )
    
    # Démarrer l'interface graphique
    webview.start(debug=False)

if __name__ == '__main__':
    main()