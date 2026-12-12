# Fujitsu AIRSTAGE Cloud for Home Assistant

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=massimomichelotti90-byte&repository=airstage-ha&category=integration)

Control Fujitsu AIRSTAGE air conditioners through the cloud service used by the AIRSTAGE mobile app.

## Features

- Climate entity with power, HVAC mode, and target temperature controls
- Separate indoor and outdoor temperature sensors for each unit
- Temperature sensors recorded by Home Assistant and available for History graphs
- Shared cloud refresh every 60 seconds
- Integration icon and Italian and English translations
- Optional animated dashboard card with mode, fan setting, and room and target temperatures

Room and outdoor readings use AIRSTAGE's temperature encoding: `(raw - 5000) / 100` °C. The outdoor sensor has no value if the controller does not report an outdoor temperature.

## Installation

Once this repository is in the Home Assistant Marketplace catalog, search for **Fujitsu AIRSTAGE Cloud** in **Settings → Apps → Marketplace**.

Until then, add this GitHub repository as a custom **Integration** in the Marketplace, or copy `custom_components/airstage` into `<config>/custom_components/airstage` and restart Home Assistant.

After installation, select **Settings → Devices & services → Add integration → Fujitsu AIRSTAGE Cloud**. Choose the region used by the AIRSTAGE app, then enter the same account credentials. Home Assistant stores the credentials in the config entry.

## Supported controls

- Power and HVAC modes: auto, cool, dry, fan, and heat
- Target temperature
- Indoor and outdoor temperatures, when reported by the unit

The reported fan setting is available as the read-only `airstage_fan_mode` attribute when the cloud returns a recognized value. Supported values are auto, quiet, low, medium, and high.

## Scheda animata AIRSTAGE

![Scheda AIRSTAGE in riscaldamento e in stato OFF](docs/airstage-card.png)

1. Aggiorna l'integrazione e riavvia Home Assistant.
2. In **Impostazioni → Dashboard → Risorse**, aggiungi `/airstage/airstage-card.js` come **Modulo JavaScript**. Se il menu Risorse non compare, attiva la **Modalità avanzata** nel profilo utente.
3. Modifica la dashboard, aggiungi la scheda **AIRSTAGE** e verifica che punti all'entità del tuo climatizzatore. Puoi anche aggiungerla in YAML sostituendo l'entità di esempio.

```yaml
type: custom:airstage-card
entity: climate.climatizzatore_soggiorno
# name: Climatizzatore soggiorno
```

La scheda mostra modalità, velocità impostata della ventola, temperatura ambiente e temperatura impostata. Il colore del flusso segue la modalità. Il ritmo cambia con la velocità della ventola quando è disponibile. L'animazione si ferma a climatizzatore spento o non disponibile e rispetta l'impostazione di sistema per ridurre il movimento.

Premi sul disegno del climatizzatore per aprire il pannello dei controlli dell'entità in Home Assistant, anche quando la scheda mostra **OFF**.

Per le unità AIRSTAGE l'animazione segue la modalità selezionata e può continuare mentre il compressore è in pausa. I dati mancanti o i codici ventola sconosciuti vengono mostrati come `—`. Le etichette sono in italiano o in inglese secondo la lingua di Home Assistant.

## Notes

The AIRSTAGE cloud API is undocumented and may vary by region, account, or controller model. This is an unofficial community integration.
