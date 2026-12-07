"""Contrôle croisé avec le vrai classeur : remplit le modèle Vision 2027 avec un état JSON de l'appli,
le fait recalculer par LibreOffice (sans interface), puis relève toutes les cellules calculées.

Usage (openpyxl n'est pas installé globalement) :
  uv run --no-project --with openpyxl python tools/libreoffice/parite.py \
      spec/Modele_Suivi_Leader_Vision2027.xlsx tests/fixtures/demo.etat.json tests/fixtures/demo.libreoffice.json
"""
import datetime as dt
import json
import os
import shutil
import subprocess
import sys
import tempfile

import openpyxl
from openpyxl.utils import get_column_letter

MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
FICHE = ['nom', 'numero', 'role', 'profession', 'situation', 'telephone', 'email', 'mentor', 'redevabilite', 'debut',
         'rythme', 'jourHeure', 'appel', 'forces', 'axesCroissance', 'contraintes', 'confidentialite', 'autorisees', 'notes']
NOTES = ['departLeader', 'departMentor', 'juinLeader', 'juinMentor', 'decLeader', 'decMentor']

# Profil LibreOffice dédié : recalcul systématique des fichiers OOXML au chargement.
XCU = """<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry" xmlns:xs="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item>
<item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="ODFRecalcMode" oor:op="fuse"><value>0</value></prop></item>
</oor:items>
"""


def d(iso):
    return dt.datetime.strptime(iso, '%Y-%m-%d') if iso else None


def put(ws, ref, v):
    if v is None or v == '':
        return
    ws[ref] = v


def remplir(wb, e):
    ws = wb['Fiche leader']
    for i, k in enumerate(FICHE):
        v = e['fiche'].get(k, '')
        put(ws, f'B{4 + i}', d(v) if k == 'debut' else v)

    ws = wb['Diagnostic']
    dg = e['diagnostic']
    for i in range(46):
        r = 18 + i
        for j, k in enumerate(NOTES):
            put(ws, f'{"CDEFGH"[j]}{r}', dg['notes'][k][i])
        put(ws, f'I{r}', dg['cible'][i])
        put(ws, f'J{r}', dg['commentaire'][i])
    for a in range(9):
        put(ws, f'H{5 + a}', dg['priorite'][a])

    ws = wb['Vision 2027']
    for a in range(9):
        v = e['vision'][a]
        put(ws, f'B{4 + a}', v['vision'])
        put(ws, f'C{4 + a}', v['indicateur'])
        put(ws, f'H{4 + a}', v['commentaire'])

    for m, nom in enumerate(MOIS):
        ws = wb[nom]
        mois = e['mois'][m]
        for a in range(9):
            for k in range(3):
                o = mois['objectifs'][a][k]
                r = 4 + 3 * a + k
                put(ws, f'B{r}', o['objectif'])
                put(ws, f'C{r}', o['plan'])
                put(ws, f'D{r}', o['indicateur'])
                put(ws, f'E{r}', d(o['echeance']))
                put(ws, f'F{r}', o['statut'])
                put(ws, f'G{r}', o['avancement'])
                put(ws, f'H{r}', o['note'])
                put(ws, f'I{r}', o['commentaire'])
        put(ws, 'B46', mois['bilan']['forts'])
        put(ws, 'B47', mois['bilan']['ameliorer'])
        put(ws, 'B48', mois['bilan']['engagements'])

    ws = wb['Habitudes']
    for i, h in enumerate(e['habitudes']):
        r = 6 + i
        put(ws, f'A{r}', h['nom'])
        put(ws, f'B{r}', h['axe'])
        put(ws, f'C{r}', h['frequence'])
        for w, v in enumerate(h['semaines']):
            put(ws, f'{get_column_letter(4 + w)}{r}', v)

    ws = wb['Entretiens']
    for i, x in enumerate(e['entretiens'][:60]):
        r = 5 + i
        put(ws, f'A{r}', d(x['date']))
        put(ws, f'C{r}', x['type'])
        put(ws, f'D{r}', x['format'])
        put(ws, f'E{r}', x['duree'])
        put(ws, f'F{r}', x['humeur'])
        put(ws, f'G{r}', x['sujets'])
        put(ws, f'H{r}', x['difficultes'])
        put(ws, f'I{r}', x['decisions'])
        put(ws, f'J{r}', x['tenus'])
        put(ws, f'K{r}', d(x['prochain']))
        put(ws, f'L{r}', x['notes'])

    ws = wb['Bilans']
    for t in range(4):
        r0 = [5, 22, 39, 56][t]
        b = e['bilans'][t]
        for a in range(9):
            x = b['axes'][a]
            put(ws, f'D{r0 + a}', x['priorite'])
            put(ws, f'E{r0 + a}', x['fonctionne'])
            put(ws, f'F{r0 + a}', x['ajuster'])
            put(ws, f'G{r0 + a}', x['decision'])
        put(ws, f'B{r0 + 10}', b['victoires'])
        put(ws, f'B{r0 + 11}', b['difficultes'])
        put(ws, f'B{r0 + 12}', b['engagements'])
    ba = e['bilanAnnuel']
    for i, k in enumerate(['change', 'atteints', 'reprendre', 'lecons', 'decision']):
        put(ws, f'B{72 + i}', ba[k])


PLAGES = {
    'Tableau de bord': ['B5:N14', 'B18:N27', 'B31:N39'],
    'Habitudes': ['BD6:BF17', 'D22:P33', 'D34:P34'],
    'Diagnostic': ['B5:G13'],
    'Vision 2027': ['D4:G13'],
    'Bilans': ['B5:C14', 'B22:C31', 'B39:C48', 'B56:C65'],
    'Export': ['A5:AC16', 'A21:AD21'],
    'Entretiens': ['C2', 'F2', 'G2'],
}
for nom in MOIS:
    PLAGES[nom] = ['B34:G43']


def valeur(v):
    if isinstance(v, dt.datetime):
        return v.strftime('%Y-%m-%d')
    if isinstance(v, str) and v == '':
        return None
    return v


def main():
    modele, etat_json, sortie = sys.argv[1:4]
    e = json.load(open(etat_json, encoding='utf-8'))
    tmp = tempfile.mkdtemp(prefix='v27-lo-')
    try:
        wb = openpyxl.load_workbook(modele)
        remplir(wb, e)
        rempli = os.path.join(tmp, 'rempli.xlsx')
        wb.save(rempli)
        profil = os.path.join(tmp, 'profil')
        os.makedirs(os.path.join(profil, 'user'))
        with open(os.path.join(profil, 'user', 'registrymodifications.xcu'), 'w') as f:
            f.write(XCU)
        out = os.path.join(tmp, 'out')
        subprocess.run(['soffice', f'-env:UserInstallation=file://{profil}', '--headless', '--calc',
                        '--convert-to', 'xlsx:Calc MS Excel 2007 XML', '--outdir', out, rempli],
                       check=True, capture_output=True, timeout=240)
        wb2 = openpyxl.load_workbook(os.path.join(out, 'rempli.xlsx'), data_only=True)
        res = {}
        for feuille, plages in PLAGES.items():
            ws = wb2[feuille]
            for p in plages:
                cellules = ws[p]
                if not isinstance(cellules, tuple):
                    cellules = ((cellules,),)
                for ligne in cellules:
                    for c in ligne:
                        res[f'{feuille}!{c.coordinate}'] = valeur(c.value)
        with open(sortie, 'w', encoding='utf-8') as f:
            json.dump(res, f, ensure_ascii=False, indent=0, sort_keys=True)
        print(f'{sortie} : {len(res)} cellules relevées')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
