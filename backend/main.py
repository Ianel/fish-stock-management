from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
import sqlite3
from contextlib import contextmanager

app = FastAPI()

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modèles Pydantic
class Produit(BaseModel):
    id: Optional[int] = None
    nom: str
    type_poisson: str  # "poisson", "fruit_mer", "crustace", "mollusque"
    origine: str  # "mer", "eau_douce", "elevage"
    provenance: Optional[str] = None  # Pays/région
    quantite: float  # En kg
    prix_achat_kg: float
    prix_vente_kg: float
    date_reception: Optional[str] = None
    date_peremption: Optional[str] = None
    etat_fraicheur: str = "excellent"  # "excellent", "bon", "moyen", "limite"
    temperature_stockage: Optional[float] = None  # En °C
    lot_numero: Optional[str] = None
    fournisseur: Optional[str] = None
    seuil_alerte: float = 5.0  # En kg
    date_ajout: Optional[str] = None

class ProduitUpdate(BaseModel):
    nom: Optional[str] = None
    type_poisson: Optional[str] = None
    origine: Optional[str] = None
    provenance: Optional[str] = None
    quantite: Optional[float] = None
    prix_achat_kg: Optional[float] = None
    prix_vente_kg: Optional[float] = None
    date_reception: Optional[str] = None
    date_peremption: Optional[str] = None
    etat_fraicheur: Optional[str] = None
    temperature_stockage: Optional[float] = None
    lot_numero: Optional[str] = None
    fournisseur: Optional[str] = None
    seuil_alerte: Optional[float] = None

class MouvementStock(BaseModel):
    id: Optional[int] = None
    produit_id: int
    type_mouvement: str  # "reception", "vente", "perte"
    quantite: float  # En kg
    prix_unitaire: Optional[float] = None
    motif: Optional[str] = None
    client: Optional[str] = None
    date_mouvement: Optional[str] = None

class Vente(BaseModel):
    id: Optional[int] = None
    produit_id: int
    quantite: float
    prix_vente_kg: float
    montant_total: Optional[float] = None
    client: Optional[str] = None
    date_vente: Optional[str] = None

# Gestionnaire de base de données
@contextmanager
def get_db():
    conn = sqlite3.connect('poissonnerie.db')
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

# Initialisation de la base de données
def init_db():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Table des produits (poissons et fruits de mer)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS produits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nom TEXT NOT NULL,
                type_poisson TEXT NOT NULL,
                origine TEXT NOT NULL,
                provenance TEXT,
                quantite REAL NOT NULL,
                prix_achat_kg REAL NOT NULL,
                prix_vente_kg REAL NOT NULL,
                date_reception TEXT,
                date_peremption TEXT,
                etat_fraicheur TEXT DEFAULT 'excellent',
                temperature_stockage REAL,
                lot_numero TEXT,
                fournisseur TEXT,
                seuil_alerte REAL DEFAULT 5.0,
                date_ajout TEXT NOT NULL
            )
        ''')
        
        # Table des mouvements de stock
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS mouvements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                produit_id INTEGER NOT NULL,
                type_mouvement TEXT NOT NULL,
                quantite REAL NOT NULL,
                prix_unitaire REAL,
                motif TEXT,
                client TEXT,
                date_mouvement TEXT NOT NULL,
                FOREIGN KEY (produit_id) REFERENCES produits (id)
            )
        ''')
        
        # Table des ventes
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS ventes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                produit_id INTEGER NOT NULL,
                quantite REAL NOT NULL,
                prix_vente_kg REAL NOT NULL,
                montant_total REAL NOT NULL,
                client TEXT,
                date_vente TEXT NOT NULL,
                FOREIGN KEY (produit_id) REFERENCES produits (id)
            )
        ''')
        
        conn.commit()

# Endpoints API
@app.on_event("startup")
async def startup_event():
    init_db()

# @app.get("/")
# async def root():
#    return {"message": "API de Gestion de Poissonnerie"}

# CRUD Produits
@app.get("/api/produits", response_model=List[Produit])
async def get_produits(type_poisson: Optional[str] = None, origine: Optional[str] = None):
    with get_db() as conn:
        cursor = conn.cursor()
        query = "SELECT * FROM produits WHERE 1=1"
        params = []
        
        if type_poisson:
            query += " AND type_poisson = ?"
            params.append(type_poisson)
        
        if origine:
            query += " AND origine = ?"
            params.append(origine)
        
        query += " ORDER BY date_peremption ASC, nom"
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@app.get("/api/produits/{produit_id}", response_model=Produit)
async def get_produit(produit_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM produits WHERE id = ?", (produit_id,))
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Produit non trouvé")
        return dict(row)

@app.post("/api/produits", response_model=Produit)
async def create_produit(product: Produit):
    with get_db() as conn:
        cursor = conn.cursor()
        date_ajout = datetime.now().isoformat()
        
        cursor.execute('''
            INSERT INTO produits (
                nom, type_poisson, origine, provenance, quantite, prix_achat_kg, prix_vente_kg,
                date_reception, date_peremption, etat_fraicheur, temperature_stockage,
                lot_numero, fournisseur, seuil_alerte, date_ajout
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            product.nom, product.type_poisson, product.origine, product.provenance,
            product.quantite, product.prix_achat_kg, product.prix_vente_kg,
            product.date_reception, product.date_peremption, product.etat_fraicheur,
            product.temperature_stockage, product.lot_numero, product.fournisseur,
            product.seuil_alerte, date_ajout
        ))
        
        conn.commit()
        product_id = cursor.lastrowid
        
        # Enregistrer la réception
        cursor.execute('''
            INSERT INTO mouvements (produit_id, type_mouvement, quantite, prix_unitaire, motif, date_mouvement)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (product_id, "reception", product.quantite, product.prix_achat_kg, "Réception initiale", date_ajout))
        conn.commit()
        
        return {**product.dict(), "id": product_id, "date_ajout": date_ajout}

@app.put("/api/produits/{produit_id}", response_model=Produit)
async def update_produit(produit_id: int, product: ProduitUpdate):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM produits WHERE id = ?", (produit_id,))
        existing = cursor.fetchone()
        if existing is None:
            raise HTTPException(status_code=404, detail="Produit non trouvé")
        
        update_fields = []
        update_values = []
        
        for field, value in product.dict(exclude_unset=True).items():
            if value is not None:
                update_fields.append(f"{field} = ?")
                update_values.append(value)
        
        if update_fields:
            update_values.append(produit_id)
            query = f"UPDATE produits SET {', '.join(update_fields)} WHERE id = ?"
            cursor.execute(query, update_values)
            conn.commit()
        
        cursor.execute("SELECT * FROM produits WHERE id = ?", (produit_id,))
        updated_row = cursor.fetchone()
        return dict(updated_row)

@app.delete("/api/produits/{produit_id}")
async def delete_produit(produit_id: int):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM mouvements WHERE produit_id = ?", (produit_id,))
        cursor.execute("DELETE FROM ventes WHERE produit_id = ?", (produit_id,))
        cursor.execute("DELETE FROM produits WHERE id = ?", (produit_id,))
        
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Produit non trouvé")
        
        conn.commit()
        return {"message": "Produit supprimé avec succès"}

# Ventes
@app.post("/api/ventes")
async def create_vente(vente: Vente):
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Vérifier le stock
        cursor.execute("SELECT quantite, nom FROM produits WHERE id = ?", (vente.produit_id,))
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Produit non trouvé")
        
        quantite_actuelle = row[0]
        nom_produit = row[1]
        
        if quantite_actuelle < vente.quantite:
            raise HTTPException(
                status_code=400, 
                detail=f"Stock insuffisant. Disponible: {quantite_actuelle} kg"
            )
        
        # Mettre à jour le stock
        nouvelle_quantite = quantite_actuelle - vente.quantite
        cursor.execute("UPDATE produits SET quantite = ? WHERE id = ?", 
                      (nouvelle_quantite, vente.produit_id))
        
        # Enregistrer la vente
        date_vente = datetime.now().isoformat()
        montant_total = vente.quantite * vente.prix_vente_kg
        
        cursor.execute('''
            INSERT INTO ventes (produit_id, quantite, prix_vente_kg, montant_total, client, date_vente)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (vente.produit_id, vente.quantite, vente.prix_vente_kg, montant_total, 
              vente.client, date_vente))
        
        vente_id = cursor.lastrowid
        
        # Enregistrer le mouvement
        cursor.execute('''
            INSERT INTO mouvements (produit_id, type_mouvement, quantite, prix_unitaire, client, date_mouvement)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (vente.produit_id, "vente", vente.quantite, vente.prix_vente_kg, 
              vente.client, date_vente))
        
        conn.commit()
        
        return {
            "id": vente_id,
            "nom_produit": nom_produit,
            "quantite": vente.quantite,
            "prix_vente_kg": vente.prix_vente_kg,
            "montant_total": montant_total,
            "client": vente.client,
            "date_vente": date_vente
        }

@app.get("/api/ventes")
async def get_ventes(date_debut: Optional[str] = None, date_fin: Optional[str] = None):
    with get_db() as conn:
        cursor = conn.cursor()
        query = '''
            SELECT v.*, p.nom as nom_produit 
            FROM ventes v
            JOIN produits p ON v.produit_id = p.id
            WHERE 1=1
        '''
        params = []
        
        if date_debut:
            query += " AND v.date_vente >= ?"
            params.append(date_debut)
        
        if date_fin:
            query += " AND v.date_vente <= ?"
            params.append(date_fin)
        
        query += " ORDER BY v.date_vente DESC LIMIT 100"
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

# Mouvements de stock
@app.post("/api/mouvements")
async def create_mouvement(movement: MouvementStock):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT quantite FROM produits WHERE id = ?", (movement.produit_id,))
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Produit non trouvé")
        
        quantite_actuelle = row[0]
        
        # Calculer la nouvelle quantité
        if movement.type_mouvement in ["vente", "perte"]:
            nouvelle_quantite = quantite_actuelle - movement.quantite
            if nouvelle_quantite < 0:
                raise HTTPException(status_code=400, detail="Quantité insuffisante en stock")
        else:  # reception
            nouvelle_quantite = quantite_actuelle + movement.quantite
        
        # Mettre à jour le stock
        cursor.execute("UPDATE produits SET quantite = ? WHERE id = ?", 
                      (nouvelle_quantite, movement.produit_id))
        
        # Enregistrer le mouvement
        date_mouvement = datetime.now().isoformat()
        cursor.execute('''
            INSERT INTO mouvements (produit_id, type_mouvement, quantite, prix_unitaire, motif, client, date_mouvement)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (movement.produit_id, movement.type_mouvement, movement.quantite, 
              movement.prix_unitaire, movement.motif, movement.client, date_mouvement))
        
        conn.commit()
        movement_id = cursor.lastrowid
        
        return {**movement.dict(), "id": movement_id, "date_mouvement": date_mouvement}

@app.get("/api/mouvements")
async def get_mouvements(produit_id: Optional[int] = None):
    with get_db() as conn:
        cursor = conn.cursor()
        
        if produit_id:
            query = '''
                SELECT m.*, p.nom as nom_produit 
                FROM mouvements m
                JOIN produits p ON m.produit_id = p.id
                WHERE m.produit_id = ? 
                ORDER BY m.date_mouvement DESC
            '''
            cursor.execute(query, (produit_id,))
        else:
            query = '''
                SELECT m.*, p.nom as nom_produit 
                FROM mouvements m
                JOIN produits p ON m.produit_id = p.id
                ORDER BY m.date_mouvement DESC LIMIT 100
            '''
            cursor.execute(query)
        
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

# Statistiques
@app.get("/api/statistiques")
async def get_statistiques():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Nombre total de produits
        cursor.execute("SELECT COUNT(*) as total FROM produits")
        total_produits = cursor.fetchone()[0]
        
        # Valeur totale du stock (prix d'achat)
        cursor.execute("SELECT SUM(quantite * prix_achat_kg) as valeur FROM produits")
        valeur_stock_achat = cursor.fetchone()[0] or 0
        
        # Valeur potentielle du stock (prix de vente)
        cursor.execute("SELECT SUM(quantite * prix_vente_kg) as valeur FROM produits")
        valeur_stock_vente = cursor.fetchone()[0] or 0
        
        # Produits en alerte
        cursor.execute("SELECT COUNT(*) as alertes FROM produits WHERE quantite <= seuil_alerte")
        produits_alerte = cursor.fetchone()[0]
        
        # Produits proche de la péremption (moins de 2 jours)
        aujourd_hui = date.today().isoformat()
        cursor.execute("""
            SELECT COUNT(*) as peremption_proche 
            FROM produits 
            WHERE date_peremption IS NOT NULL 
            AND date_peremption <= date(?, '+2 days')
        """, (aujourd_hui,))
        produits_peremption = cursor.fetchone()[0]
        
        # Chiffre d'affaires du jour
        cursor.execute("""
            SELECT SUM(montant_total) as ca_jour 
            FROM ventes 
            WHERE date(date_vente) = date('now', 'localtime')
        """)
        ca_jour = cursor.fetchone()[0] or 0
        
        # Produits par type
        cursor.execute("SELECT type_poisson, COUNT(*) as count, SUM(quantite) as quantite_totale FROM produits GROUP BY type_poisson")
        types = [{"type": row[0], "count": row[1], "quantite": row[2]} for row in cursor.fetchall()]
        
        return {
            "total_produits": total_produits,
            "valeur_stock_achat": round(valeur_stock_achat, 2),
            "valeur_stock_vente": round(valeur_stock_vente, 2),
            "marge_potentielle": round(valeur_stock_vente - valeur_stock_achat, 2),
            "produits_alerte": produits_alerte,
            "produits_peremption": produits_peremption,
            "ca_jour": round(ca_jour, 2),
            "types_poissons": types
        }

@app.get("/api/alertes")
async def get_alertes():
    with get_db() as conn:
        cursor = conn.cursor()
        aujourd_hui = date.today().isoformat()
        
        # Alertes de stock bas
        cursor.execute('''
            SELECT *, 'stock_bas' as type_alerte
            FROM produits 
            WHERE quantite <= seuil_alerte 
            ORDER BY quantite ASC
        ''')
        alertes_stock = [dict(row) for row in cursor.fetchall()]
        
        # Alertes de péremption
        cursor.execute("""
            SELECT *, 'peremption_proche' as type_alerte
            FROM produits 
            WHERE date_peremption IS NOT NULL 
            AND date_peremption <= date(?, '+2 days')
            ORDER BY date_peremption ASC
        """, (aujourd_hui,))
        alertes_peremption = [dict(row) for row in cursor.fetchall()]
        
        return {
            "stock_bas": alertes_stock,
            "peremption_proche": alertes_peremption
        }

@app.get("/api/produits-perimes")
async def get_produits_perimes():
    with get_db() as conn:
        cursor = conn.cursor()
        aujourd_hui = date.today().isoformat()
        
        cursor.execute("""
            SELECT * FROM produits 
            WHERE date_peremption IS NOT NULL 
            AND date_peremption < ?
            ORDER BY date_peremption DESC
        """, (aujourd_hui,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)