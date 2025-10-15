import React, { useState, useEffect } from 'react';
import {
  makeStyles,
  Button,
  Card,
  CardHeader,
  Text,
  Input,
  Label,
  Select,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogActions,
  DialogContent,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHeader,
  TableHeaderCell,
  TableCellLayout,
  Badge,
  Spinner,
  Toast,
  Toaster,
  useToastController,
  useId,
  Textarea,
  Tab,
  TabList,
} from '@fluentui/react-components';
import {
  Add24Regular,
  Delete24Regular,
  Edit24Regular,
  Money24Regular,
  ArrowUpload24Regular,
  Warning24Regular,
  Food24Regular,
  CheckmarkCircle24Regular,
} from '@fluentui/react-icons';
import axios from 'axios';

const useStyles = makeStyles({
  container: {
    padding: '20px',
    maxWidth: '1600px',
    margin: '0 auto',
    backgroundColor: '#f5f9fc',
    minHeight: '100vh',
  },
  header: {
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    backgroundColor: '#0078d4',
    borderRadius: '8px',
    color: 'white',
  },
  statsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '15px',
    marginBottom: '25px',
  },
  statCard: {
    padding: '20px',
    backgroundColor: 'white',
    borderLeft: '4px solid #0078d4',
  },
  alertCard: {
    padding: '15px',
    backgroundColor: '#fff4e6',
    borderLeft: '4px solid #ff8c00',
    marginBottom: '20px',
  },
  dangerCard: {
    padding: '15px',
    backgroundColor: '#ffe6e6',
    borderLeft: '4px solid #d13438',
    marginBottom: '20px',
  },
  tableContainer: {
    marginTop: '20px',
    overflowX: 'auto',
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '15px',
    marginBottom: '15px',
  },
  formField: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  fullWidth: {
    gridColumn: '1 / -1',
  },
  actionButtons: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
  },
  tabContent: {
    marginTop: '20px',
  },
  filterBar: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  },
});

const API_URL = 'http://127.0.0.1:8000/api';

const TYPES_POISSON = [
  { value: 'poisson', label: 'Poisson' },
  { value: 'fruit_mer', label: 'Fruit de mer' },
  { value: 'crustace', label: 'Crustacé' },
  { value: 'mollusque', label: 'Mollusque' },
];

const ORIGINES = [
  { value: 'mer', label: 'Mer' },
  { value: 'eau_douce', label: 'Eau douce' },
  { value: 'elevage', label: 'Élevage' },
];

const ETATS_FRAICHEUR = [
  { value: 'excellent', label: 'Excellent', color: 'success' },
  { value: 'bon', label: 'Bon', color: 'success' },
  { value: 'moyen', label: 'Moyen', color: 'warning' },
  { value: 'limite', label: 'Limite', color: 'danger' },
];

function App() {
  const styles = useStyles();
  const toasterId = useId('toaster');
  const { dispatchToast } = useToastController(toasterId);

  const [selectedTab, setSelectedTab] = useState('produits');
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [ventes, setVentes] = useState([]);
  const [stats, setStats] = useState(null);
  const [alertes, setAlertes] = useState({ stock_bas: [], peremption_proche: [] });
  const [loading, setLoading] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [venteDialogOpen, setVenteDialogOpen] = useState(false);
  const [receptionDialogOpen, setReceptionDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [filterType, setFilterType] = useState('');
  const [filterOrigine, setFilterOrigine] = useState('');

  const [formData, setFormData] = useState({
    nom: '',
    type_poisson: 'poisson',
    origine: 'mer',
    provenance: '',
    quantite: 0,
    prix_achat_kg: 0,
    prix_vente_kg: 0,
    date_reception: new Date().toISOString().split('T')[0],
    date_peremption: '',
    etat_fraicheur: 'excellent',
    temperature_stockage: 2,
    lot_numero: '',
    fournisseur: '',
    seuil_alerte: 5,
  });

  const [venteData, setVenteData] = useState({
    produit_id: null,
    quantite: 0,
    prix_vente_kg: 0,
    client: '',
  });

  const [receptionData, setReceptionData] = useState({
    produit_id: null,
    quantite: 0,
    prix_unitaire: 0,
    motif: 'Réception fournisseur',
  });

  useEffect(() => {
    loadData();
  }, [selectedTab, filterType, filterOrigine]);

  const loadData = async () => {
    setLoading(true);
    try {
      let params = {};
      if (filterType) params.type_poisson = filterType;
      if (filterOrigine) params.origine = filterOrigine;

      const [productsRes, statsRes, alertesRes] = await Promise.all([
        axios.get(`${API_URL}/produits`, { params }),
        axios.get(`${API_URL}/statistiques`),
        axios.get(`${API_URL}/alertes`),
      ]);

      setProducts(productsRes.data);
      setStats(statsRes.data);
      setAlertes(alertesRes.data);

      if (selectedTab === 'mouvements') {
        const movementsRes = await axios.get(`${API_URL}/mouvements`);
        setMovements(movementsRes.data);
      }

      if (selectedTab === 'ventes') {
        const ventesRes = await axios.get(`${API_URL}/ventes`);
        setVentes(ventesRes.data);
      }
    } catch (error) {
      showToast('Erreur lors du chargement des données', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, intent = 'success') => {
    dispatchToast(
      <Toast>
        <Text>{message}</Text>
      </Toast>,
      { intent }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await axios.put(`${API_URL}/produits/${editingProduct.id}`, formData);
        showToast('Produit modifié avec succès');
      } else {
        await axios.post(`${API_URL}/produits`, formData);
        showToast('Produit ajouté avec succès');
      }
      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error) {
      showToast('Erreur lors de la sauvegarde', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      try {
        await axios.delete(`${API_URL}/produits/${id}`);
        showToast('Produit supprimé avec succès');
        loadData();
      } catch (error) {
        showToast('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      nom: product.nom,
      type_poisson: product.type_poisson,
      origine: product.origine,
      provenance: product.provenance || '',
      quantite: product.quantite,
      prix_achat_kg: product.prix_achat_kg,
      prix_vente_kg: product.prix_vente_kg,
      date_reception: product.date_reception || '',
      date_peremption: product.date_peremption || '',
      etat_fraicheur: product.etat_fraicheur,
      temperature_stockage: product.temperature_stockage || 2,
      lot_numero: product.lot_numero || '',
      fournisseur: product.fournisseur || '',
      seuil_alerte: product.seuil_alerte,
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      type_poisson: 'poisson',
      origine: 'mer',
      provenance: '',
      quantite: 0,
      prix_achat_kg: 0,
      prix_vente_kg: 0,
      date_reception: new Date().toISOString().split('T')[0],
      date_peremption: '',
      etat_fraicheur: 'excellent',
      temperature_stockage: 2,
      lot_numero: '',
      fournisseur: '',
      seuil_alerte: 5,
    });
    setEditingProduct(null);
  };

  const handleVente = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/ventes`, venteData);
      showToast('Vente enregistrée avec succès');
      setVenteDialogOpen(false);
      setVenteData({ produit_id: null, quantite: 0, prix_vente_kg: 0, client: '' });
      loadData();
    } catch (error) {
      showToast(error.response?.data?.detail || 'Erreur lors de la vente', 'error');
    }
  };

  const handleReception = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/mouvements`, {
        ...receptionData,
        type_mouvement: 'reception',
      });
      showToast('Réception enregistrée avec succès');
      setReceptionDialogOpen(false);
      setReceptionData({ produit_id: null, quantite: 0, prix_unitaire: 0, motif: 'Réception fournisseur' });
      loadData();
    } catch (error) {
      showToast('Erreur lors de la réception', 'error');
    }
  };

  const openVenteDialog = (product) => {
    setVenteData({
      produit_id: product.id,
      quantite: 0,
      prix_vente_kg: product.prix_vente_kg,
      client: '',
    });
    setVenteDialogOpen(true);
  };

  const openReceptionDialog = (productId) => {
    setReceptionData({
      produit_id: productId,
      quantite: 0,
      prix_unitaire: 0,
      motif: 'Réception fournisseur',
    });
    setReceptionDialogOpen(true);
  };

  const getEtatFraicheurBadge = (etat) => {
    const etatInfo = ETATS_FRAICHEUR.find(e => e.value === etat);
    return etatInfo || ETATS_FRAICHEUR[0];
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const joursAvantPeremption = (datePeremption) => {
    if (!datePeremption) return null;
    const aujourd_hui = new Date();
    const datePerem = new Date(datePeremption);
    const diffTime = datePerem - aujourd_hui;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading && !products.length) {
    return (
      <div className={styles.container}>
        <Spinner label="Chargement..." />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Toaster toasterId={toasterId} />

      <div className={styles.header}>
        <div>
          <Text size={900} weight="bold" style={{ color: 'white' }}>
            🐟 Gestion de Poissonnerie
          </Text>
          <Text size={400} style={{ color: 'white', marginTop: '5px' }}>
            Système de gestion des stocks et ventes
          </Text>
        </div>
      </div>

      {stats && (
        <div className={styles.statsContainer}>
          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              Total Produits
            </Text>
            <Text size={800} weight="bold" style={{ color: '#0078d4' }}>
              {stats.total_produits}
            </Text>
          </Card>

          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              Valeur Stock (Achat)
            </Text>
            <Text size={800} weight="bold" style={{ color: '#0078d4' }}>
              {stats.valeur_stock_achat.toFixed(2)} €
            </Text>
          </Card>

          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              Valeur Stock (Vente)
            </Text>
            <Text size={800} weight="bold" style={{ color: '#107c10' }}>
              {stats.valeur_stock_vente.toFixed(2)} €
            </Text>
          </Card>

          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              Marge Potentielle
            </Text>
            <Text size={800} weight="bold" style={{ color: '#107c10' }}>
              {stats.marge_potentielle.toFixed(2)} €
            </Text>
          </Card>

          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              CA Aujourd'hui
            </Text>
            <Text size={800} weight="bold" style={{ color: '#107c10' }}>
              {stats.ca_jour.toFixed(2)} €
            </Text>
          </Card>

          <Card className={styles.statCard}>
            <Text size={400} weight="semibold" style={{ color: '#666' }}>
              Alertes Stock
            </Text>
            <Text size={800} weight="bold" style={{ color: '#d13438' }}>
              {stats.produits_alerte}
            </Text>
          </Card>
        </div>
      )}

      {alertes.peremption_proche.length > 0 && (
        <Card className={styles.dangerCard}>
          <CardHeader
            header={
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Warning24Regular style={{ color: '#d13438' }} />
                <Text weight="semibold">⚠️ Produits proche de la péremption</Text>
              </div>
            }
          />
          <div style={{ padding: '10px 20px' }}>
            {alertes.peremption_proche.map((alert) => {
              const jours = joursAvantPeremption(alert.date_peremption);
              return (
                <Text key={alert.id} block style={{ marginBottom: '5px' }}>
                  • <strong>{alert.nom}</strong> - Péremption: {formatDate(alert.date_peremption)} 
                  ({jours === 0 ? "AUJOURD'HUI" : jours === 1 ? '1 jour' : `${jours} jours`}) 
                  - Stock: {alert.quantite} kg
                </Text>
              );
            })}
          </div>
        </Card>
      )}

      {alertes.stock_bas.length > 0 && (
        <Card className={styles.alertCard}>
          <CardHeader
            header={
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Warning24Regular style={{ color: '#ff8c00' }} />
                <Text weight="semibold">Stock bas</Text>
              </div>
            }
          />
          <div style={{ padding: '10px 20px' }}>
            {alertes.stock_bas.map((alert) => (
              <Text key={alert.id} block>
                • {alert.nom} - Stock: {alert.quantite} kg (Seuil: {alert.seuil_alerte} kg)
              </Text>
            ))}
          </div>
        </Card>
      )}

      <TabList selectedValue={selectedTab} onTabSelect={(e, data) => setSelectedTab(data.value)}>
        <Tab value="produits">📦 Produits</Tab>
        <Tab value="ventes">💰 Ventes</Tab>
        <Tab value="mouvements">📊 Mouvements</Tab>
      </TabList>

      <div className={styles.tabContent}>
        {selectedTab === 'produits' && (
          <>
            <div className={styles.filterBar}>
              <Button
                appearance="primary"
                icon={<Add24Regular />}
                onClick={() => {
                  resetForm();
                  setDialogOpen(true);
                }}
              >
                Ajouter un produit
              </Button>

              <Select
                value={filterType}
                onChange={(e, data) => setFilterType(data.value)}
                style={{ minWidth: '150px' }}
              >
                <option value="">Tous les types</option>
                {TYPES_POISSON.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </Select>

              <Select
                value={filterOrigine}
                onChange={(e, data) => setFilterOrigine(data.value)}
                style={{ minWidth: '150px' }}
              >
                <option value="">Toutes origines</option>
                {ORIGINES.map(origine => (
                  <option key={origine.value} value={origine.value}>{origine.label}</option>
                ))}
              </Select>
            </div>

            <Card className={styles.tableContainer}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Nom</TableHeaderCell>
                    <TableHeaderCell>Type</TableHeaderCell>
                    <TableHeaderCell>Origine</TableHeaderCell>
                    <TableHeaderCell>Stock (kg)</TableHeaderCell>
                    <TableHeaderCell>Prix vente/kg</TableHeaderCell>
                    <TableHeaderCell>Péremption</TableHeaderCell>
                    <TableHeaderCell>Fraîcheur</TableHeaderCell>
                    <TableHeaderCell>Actions</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const jours = joursAvantPeremption(product.date_peremption);
                    const etatBadge = getEtatFraicheurBadge(product.etat_fraicheur);
                    
                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <TableCellLayout>
                            <strong>{product.nom}</strong>
                            {product.quantite <= product.seuil_alerte && (
                              <Badge appearance="filled" color="danger" style={{ marginLeft: '8px' }}>
                                Stock bas
                              </Badge>
                            )}
                          </TableCellLayout>
                        </TableCell>
                        <TableCell>
                          {TYPES_POISSON.find(t => t.value === product.type_poisson)?.label}
                        </TableCell>
                        <TableCell>
                          {ORIGINES.find(o => o.value === product.origine)?.label}
                          {product.provenance && ` (${product.provenance})`}
                        </TableCell>
                        <TableCell>
                          <strong>{product.quantite}</strong> kg
                        </TableCell>
                        <TableCell>{product.prix_vente_kg.toFixed(2)} €</TableCell>
                        <TableCell>
                          {product.date_peremption ? (
                            <div>
                              {formatDate(product.date_peremption)}
                              {jours !== null && (
                                <Badge
                                  appearance="filled"
                                  color={jours <= 1 ? 'danger' : jours <= 2 ? 'warning' : 'success'}
                                  style={{ marginLeft: '5px', fontSize: '10px' }}
                                >
                                  J-{jours}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            'N/A'
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge appearance="filled" color={etatBadge.color}>
                            {etatBadge.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className={styles.actionButtons}>
                            <Button
                              size="small"
                              appearance="primary"
                              icon={<Money24Regular />}
                              onClick={() => openVenteDialog(product)}
                            >
                              Vendre
                            </Button>
                            <Button
                              size="small"
                              icon={<ArrowUpload24Regular />}
                              onClick={() => openReceptionDialog(product.id)}
                            >
                              Réception
                            </Button>
                            <Button
                              size="small"
                              icon={<Edit24Regular />}
                              onClick={() => handleEdit(product)}
                            />
                            <Button
                              size="small"
                              icon={<Delete24Regular />}
                              onClick={() => handleDelete(product.id)}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          </>
        )}

        {selectedTab === 'ventes' && (
          <Card className={styles.tableContainer}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Produit</TableHeaderCell>
                  <TableHeaderCell>Quantité</TableHeaderCell>
                  <TableHeaderCell>Prix/kg</TableHeaderCell>
                  <TableHeaderCell>Montant</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ventes.map((vente) => (
                  <TableRow key={vente.id}>
                    <TableCell>
                      {new Date(vente.date_vente).toLocaleString('fr-FR')}
                    </TableCell>
                    <TableCell><strong>{vente.nom_produit}</strong></TableCell>
                    <TableCell>{vente.quantite} kg</TableCell>
                    <TableCell>{vente.prix_vente_kg.toFixed(2)} €</TableCell>
                    <TableCell>
                      <strong style={{ color: '#107c10' }}>
                        {vente.montant_total.toFixed(2)} €
                      </strong>
                    </TableCell>
                    <TableCell>{vente.client || 'Client anonyme'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}

        {selectedTab === 'mouvements' && (
          <Card className={styles.tableContainer}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Produit</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Quantité</TableHeaderCell>
                  <TableHeaderCell>Motif</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>
                      {new Date(movement.date_mouvement).toLocaleString('fr-FR')}
                    </TableCell>
                    <TableCell><strong>{movement.nom_produit}</strong></TableCell>
                    <TableCell>
                      <Badge
                        appearance="filled"
                        color={
                          movement.type_mouvement === 'reception' ? 'success' :
                          movement.type_mouvement === 'vente' ? 'informative' : 'danger'
                        }
                      >
                        {movement.type_mouvement === 'reception' ? '📥 Réception' :
                         movement.type_mouvement === 'vente' ? '💰 Vente' : '❌ Perte'}
                      </Badge>
                    </TableCell>
                    <TableCell>{movement.quantite} kg</TableCell>
                    <TableCell>{movement.motif || movement.client || 'N/A'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>

      {/* Dialog Ajouter/Modifier Produit */}
      <Dialog open={dialogOpen} onOpenChange={(e, data) => setDialogOpen(data.open)}>
        <DialogSurface style={{ maxWidth: '700px' }}>
          <form onSubmit={handleSubmit}>
            <DialogBody>
              <DialogTitle>
                {editingProduct ? 'Modifier le produit' : 'Ajouter un produit'}
              </DialogTitle>
              <DialogContent>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <Label required>Nom du produit</Label>
                    <Input
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      placeholder="Ex: Saumon frais"
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label required>Type</Label>
                    <Select
                      value={formData.type_poisson}
                      onChange={(e, data) => setFormData({ ...formData, type_poisson: data.value })}
                      required
                    >
                      {TYPES_POISSON.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </Select>
                  </div>

                  <div className={styles.formField}>
                    <Label required>Origine</Label>
                    <Select
                      value={formData.origine}
                      onChange={(e, data) => setFormData({ ...formData, origine: data.value })}
                      required
                    >
                      {ORIGINES.map(origine => (
                        <option key={origine.value} value={origine.value}>{origine.label}</option>
                      ))}
                    </Select>
                  </div>

                  <div className={styles.formField}>
                    <Label>Provenance</Label>
                    <Input
                      value={formData.provenance}
                      onChange={(e) => setFormData({ ...formData, provenance: e.target.value })}
                      placeholder="Ex: Norvège, Bretagne..."
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label required>Quantité (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.quantite}
                      onChange={(e) =>
                        setFormData({ ...formData, quantite: parseFloat(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label required>Prix achat/kg (€)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.prix_achat_kg}
                      onChange={(e) =>
                        setFormData({ ...formData, prix_achat_kg: parseFloat(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label required>Prix vente/kg (€)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.prix_vente_kg}
                      onChange={(e) =>
                        setFormData({ ...formData, prix_vente_kg: parseFloat(e.target.value) || 0 })
                      }
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>Date de réception</Label>
                    <Input
                      type="date"
                      value={formData.date_reception}
                      onChange={(e) => setFormData({ ...formData, date_reception: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>Date de péremption</Label>
                    <Input
                      type="date"
                      value={formData.date_peremption}
                      onChange={(e) => setFormData({ ...formData, date_peremption: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>État de fraîcheur</Label>
                    <Select
                      value={formData.etat_fraicheur}
                      onChange={(e, data) => setFormData({ ...formData, etat_fraicheur: data.value })}
                    >
                      {ETATS_FRAICHEUR.map(etat => (
                        <option key={etat.value} value={etat.value}>{etat.label}</option>
                      ))}
                    </Select>
                  </div>

                  <div className={styles.formField}>
                    <Label>Température stockage (°C)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.temperature_stockage}
                      onChange={(e) =>
                        setFormData({ ...formData, temperature_stockage: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>N° de lot</Label>
                    <Input
                      value={formData.lot_numero}
                      onChange={(e) => setFormData({ ...formData, lot_numero: e.target.value })}
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>Fournisseur</Label>
                    <Input
                      value={formData.fournisseur}
                      onChange={(e) => setFormData({ ...formData, fournisseur: e.target.value })}
                      placeholder="Nom du fournisseur"
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>Seuil d'alerte (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.seuil_alerte}
                      onChange={(e) =>
                        setFormData({ ...formData, seuil_alerte: parseFloat(e.target.value) || 5 })
                      }
                    />
                  </div>
                </div>
              </DialogContent>
              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="secondary">Annuler</Button>
                </DialogTrigger>
                <Button type="submit" appearance="primary">
                  {editingProduct ? 'Modifier' : 'Ajouter'}
                </Button>
              </DialogActions>
            </DialogBody>
          </form>
        </DialogSurface>
      </Dialog>

      {/* Dialog Vente */}
      <Dialog
        open={venteDialogOpen}
        onOpenChange={(e, data) => setVenteDialogOpen(data.open)}
      >
        <DialogSurface>
          <form onSubmit={handleVente}>
            <DialogBody>
              <DialogTitle>💰 Enregistrer une vente</DialogTitle>
              <DialogContent>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <Label required>Quantité (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={venteData.quantite}
                      onChange={(e) =>
                        setVenteData({
                          ...venteData,
                          quantite: parseFloat(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label required>Prix vente/kg (€)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={venteData.prix_vente_kg}
                      onChange={(e) =>
                        setVenteData({
                          ...venteData,
                          prix_vente_kg: parseFloat(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>

                  <div className={`${styles.formField} ${styles.fullWidth}`}>
                    <Label>Nom du client (optionnel)</Label>
                    <Input
                      value={venteData.client}
                      onChange={(e) =>
                        setVenteData({ ...venteData, client: e.target.value })
                      }
                      placeholder="Nom du client..."
                    />
                  </div>

                  {venteData.quantite > 0 && venteData.prix_vente_kg > 0 && (
                    <div className={`${styles.formField} ${styles.fullWidth}`}>
                      <Card style={{ padding: '15px', backgroundColor: '#e8f5e9' }}>
                        <Text size={600} weight="bold">
                          Montant total: {(venteData.quantite * venteData.prix_vente_kg).toFixed(2)} €
                        </Text>
                      </Card>
                    </div>
                  )}
                </div>
              </DialogContent>
              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="secondary">Annuler</Button>
                </DialogTrigger>
                <Button type="submit" appearance="primary">
                  Enregistrer la vente
                </Button>
              </DialogActions>
            </DialogBody>
          </form>
        </DialogSurface>
      </Dialog>

      {/* Dialog Réception */}
      <Dialog
        open={receptionDialogOpen}
        onOpenChange={(e, data) => setReceptionDialogOpen(data.open)}
      >
        <DialogSurface>
          <form onSubmit={handleReception}>
            <DialogBody>
              <DialogTitle>📥 Réception de stock</DialogTitle>
              <DialogContent>
                <div className={styles.formGrid}>
                  <div className={styles.formField}>
                    <Label required>Quantité (kg)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={receptionData.quantite}
                      onChange={(e) =>
                        setReceptionData({
                          ...receptionData,
                          quantite: parseFloat(e.target.value) || 0,
                        })
                      }
                      required
                    />
                  </div>

                  <div className={styles.formField}>
                    <Label>Prix achat/kg (€)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={receptionData.prix_unitaire}
                      onChange={(e) =>
                        setReceptionData({
                          ...receptionData,
                          prix_unitaire: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>

                  <div className={`${styles.formField} ${styles.fullWidth}`}>
                    <Label>Motif</Label>
                    <Textarea
                      value={receptionData.motif}
                      onChange={(e) =>
                        setReceptionData({ ...receptionData, motif: e.target.value })
                      }
                      rows={2}
                    />
                  </div>
                </div>
              </DialogContent>
              <DialogActions>
                <DialogTrigger disableButtonEnhancement>
                  <Button appearance="secondary">Annuler</Button>
                </DialogTrigger>
                <Button type="submit" appearance="primary">
                  Enregistrer
                </Button>
              </DialogActions>
            </DialogBody>
          </form>
        </DialogSurface>
      </Dialog>
    </div>
  );
}

export default App;