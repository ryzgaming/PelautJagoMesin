#!/usr/bin/env python3
"""Author two illustrative streams from the existing plate model datum.

This is a source-data generator, not a hydraulic solver or OEM reconstruction.
Run from any directory; generated JSON is consumed unchanged by the shared viewer.
"""
from pathlib import Path
import hashlib
import json

PACKAGE = Path(__file__).resolve().parents[2]
ROOT = PACKAGE.parents[1]
ASSETS = PACKAGE / 'model/assets'
DESIGN_PATH = ASSETS / 'design.json'
DESIGN = json.loads(DESIGN_PATH.read_text())
D = DESIGN['dimensions']
SOURCE = 'produksi/cooler-heater-plate-r01/agensi/produksi/tempa/cooler_heater_plate.py'
SOURCE_JS = SOURCE[:-3] + '.js'
FRONT = -.048  # source datum from cooler_heater_plate.py, checked by check_plate_flow.py
PLATE_01 = FRONT + .013
RADIUS = .002
REVISION = 'plate-flow-r01-20261204'
PRINCIPLE = 'https://www.alfalaval.com/microsites/gasketed-plate-heat-exchangers/tools/how-gphes-work/'
ref = [{'path': SOURCE, 'locator': 'FRONT, PORTS, plate_at, gasket_at, end_seal_at'},
       {'path': 'produksi/cooler-heater-plate-r01/model/assets/design.json',
        'locator': 'dimensions, ports, sealLayout'}]


def q(v):
    return [round(float(x), 9) for x in v]


def make_link(channel_index, port_in, port_out, medium):
    """Divide the route at real source interfaces; preserve passage and carrier IDs."""
    by_id = {p['id']: p for p in DESIGN['ports']}
    inlet, outlet = by_id[port_in], by_id[port_out]
    y0, y1, z = inlet['y'], outlet['y'], inlet['z']
    assert z == outlet['z']
    cx = PLATE_01 + channel_index * D['pitch']
    gx = cx + D['pitch']/2
    half = D['plateThickness']/2
    sign = 1 if y1 > y0 else -1
    spans = []

    def span(carrier, passage, points):
        spans.append({'carrier': carrier, 'passage': passage, 'kind': 'hidden',
                      'polyline': True, 'radius_m': RADIUS, 'points': [q(p) for p in points]})

    span('ports', port_in+'_nozzle', [[FRONT-.154,y0,z],[FRONT-.055,y0,z]])
    span('frame', port_in+'_frame', [[FRONT-.055,y0,z],[FRONT,y0,z]])
    span('gasket_end_front', port_in+'_end_seal', [[FRONT,y0,z],[PLATE_01-half,y0,z]])
    for index in range(channel_index+1):
        pc = PLATE_01 + index*D['pitch']
        span(f'plate_{index+1:02}', port_in+'_manifold', [[pc-half,y0,z],[pc+half,y0,z]])
        if index < channel_index:
            span(f'gasket_{index+1:02}', port_in+'_isolated_manifold',
                 [[pc+half,y0,z],[pc+D['pitch']-half,y0,z]])
    channel = f'gasket_{channel_index+1:02}'
    span(channel, f'channel_{channel_index+1:02}', [
        [cx+half,y0,z], [gx,y0,z], [gx,y0+sign*.06,z],
        [gx,y0+sign*.10,0], [gx,y1-sign*.10,0], [gx,y1-sign*.06,z],
        [gx,y1,z], [cx+half,y1,z]])
    for index in range(channel_index,-1,-1):
        pc = PLATE_01 + index*D['pitch']
        span(f'plate_{index+1:02}', port_out+'_manifold', [[pc+half,y1,z],[pc-half,y1,z]])
        if index:
            span(f'gasket_{index:02}', port_out+'_isolated_manifold',
                 [[pc-half,y1,z],[pc-D['pitch']+half,y1,z]])
    span('gasket_end_front', port_out+'_end_seal', [[PLATE_01-half,y1,z],[FRONT,y1,z]])
    span('frame', port_out+'_frame', [[FRONT,y1,z],[FRONT-.055,y1,z]])
    span('ports', port_out+'_nozzle', [[FRONT-.055,y1,z],[FRONT-.154,y1,z]])
    return {'from': port_in, 'to': port_out, 'medium': medium, 'status': 'partial',
            'geometry_basis': 'UNVERIFIED', 'direction_basis': 'ILLUSTRATIVE',
            'source_refs': ref, 'spans': spans}


links = {'a_demo': make_link(0, 'A_IN', 'A_OUT', 'fresh_water'),
         'b_demo': make_link(1, 'B_IN', 'B_OUT', 'sea_water')}
ports = {p['id']: {'anchor': q([FRONT-.154,p['y'],p['z']]), 'normal': [-1,0,0],
                    'owner': 'ports', 'basis': 'ESTIMATED_SOURCE_GEOMETRY'}
         for p in DESIGN['ports']}
routes = {
    'schemaVersion': 1, 'revision': REVISION, 'modelId': DESIGN['id'],
    'status': 'PARTIAL_UNVERIFIED', 'units': 'm',
    'datum': {'up': '+Y', 'stackAxis': '+X', 'transverseAxis': '+Z', 'source': SOURCE},
    'registration_tolerance_m': None,
    'tolerance_basis': 'Direct source coordinates, no measured/OEM registration tolerance available.',
    'scenario': 'Skenario edukatif: FW panas pada sirkuit A, SW dingin pada sirkuit B. Pilihan media dan arah bukan identitas servis mesin pada foto.',
    'limits': [
        'Dua lintasan representatif pada channel 01 dan 02; distribusi pada seluruh 11 channel tidak dihitung.',
        'Plate, gasket, manifold dan seluruh dimensinya tetap estimasi model; rute bukan bukti OEM.',
        'Gradasi hanya menunjukkan arah perpindahan panas kualitatif; suhu, debit, tekanan dan kekedapan tidak dihitung.',
        'Start menjalankan kedua aliran ilustratif bersama. Bukan prosedur pengoperasian kapal atau urutan valve.',
        'Rute terikat pose terpasang; sembunyikan aliran ketika model diurai atau target diisolasi.'
    ],
    'ports': ports, 'links': links,
    'presentation': {
        'startMode': 'rakitan', 'startXray': 85,
        'xrayGroups': ['frame','pressure'] + [f'plate_{i+1:02}' for i in range(D['plateCount'])],
        'illustratedRoutes': {
            'a_demo': {'inlet':'#ff491c','outlet':'#ffcc44','label':'FW · panas → mendingin'},
            'b_demo': {'inlet':'#208cff','outlet':'#56e9d2','label':'SW · dingin → menghangat'}
        }
    }
}

scope = {
    'schemaVersion': 1, 'revision': REVISION, 'modelId': DESIGN['id'],
    'applicability': 'Generic gasketed plate-and-frame; single-pass teaching arrangement; exact OEM UNKNOWN',
    'reason': 'Two explicitly illustrative streams in the unchanged source plate geometry.',
    'specialist_agent_id': '/root/audit_status_repo',
    'review_status': 'UNVERIFIED', 'owner_approval': 'PENDING', 'publication': 'PENDING',
    'source_refs': ref + [{'url': PRINCIPLE, 'locator': 'How gasketed plate heat exchangers work; Liquid/Liquid GPHE',
                          'checked_date': '2026-12-04', 'applicability': 'GENERIC_ONLY',
                          'scope': 'General alternating channel/counter-current principle; not dimensions or OEM identity.'}],
    'ports': {k: {**v, 'medium': 'fresh_water' if k.startswith('A_') else 'sea_water',
                  'source_refs': ref} for k,v in ports.items()},
    'circuits': {
        'a_illustrative': {'mode':'illustrative-running','medium':'fresh_water','topology':'open',
                          'inlets':['A_IN'],'outlets':['A_OUT'],'source_refs':ref},
        'b_illustrative': {'mode':'illustrative-running','medium':'sea_water','topology':'open',
                          'inlets':['B_IN'],'outlets':['B_OUT'],'source_refs':ref}
    },
    'links': {k: {'circuit': 'a_illustrative' if k=='a_demo' else 'b_illustrative',
                  'from':v['from'],'to':v['to'],'direction_basis':'ILLUSTRATIVE','source_refs':ref}
              for k,v in links.items()},
    'carrier_ids': sorted({s['carrier'] for link in links.values() for s in link['spans']}),
    'exchangers': {'plate_02': {'streams': [
        {'mode':'illustrative-running','inlet':'A_IN','outlet':'A_OUT','passage':'channel_01'},
        {'mode':'illustrative-running','inlet':'B_IN','outlet':'B_OUT','passage':'channel_02'}]}},
    'limits': routes['limits']
}


def step(key, target, groups, label, detail, route=None, route_range=None):
    result = {'step_id': 'phe-'+key, 'target': target, 'groups': groups,
              'context': ['frame','pressure','plate_01','plate_02','plate_03'],
              'mode': 'rakitan', 'xray': 85, 'duration_sec': 7,
              'label': label, 'detail': detail, 'evidence_status': 'ILLUSTRATIVE',
              'source_refs': ref}
    if route:
        result['route'] = route
        result['route_range'] = route_range
    return result


tour = {'schemaVersion':1, 'revision':REVISION, 'modelId':DESIGN['id'], 'status':'UNVERIFIED',
        'steps': [
    step('overview','frame',['frame','pressure','ports'],
         'Frame menahan plate pack dan empat sambungan.',
         'Model plate-and-frame generik, bukan unit OEM tertentu. FW adalah air tawar dan SW adalah air laut dalam skenario pilihan ini; media servis pada foto belum diketahui.'),
    step('fw-in','ports',['ports','frame','plate_01','gasket_01'],
         'FW panas masuk melalui port A bagian atas.',
         'Sirkuit A memasuki manifold kiri atas, lalu satu jalur ilustratif masuk ke channel 01. Aliran seluruh channel dan pembagian debit tidak dihitung.', 'a_demo',[0,.15]),
    step('fw-channel','gasket_01',['plate_01','gasket_01','plate_02'],
         'FW mengalir turun di channel A.',
         'Pita mengikuti celah antara plate 01 dan 02. Gasket channel 01 mengisolasi port B; ini lintasan representatif dalam geometri estimasi, bukan distribusi aliran hasil CFD.', 'a_demo',[.38,.62]),
    step('heat-transfer','plate_02',['plate_01','plate_02','plate_03'],
         'Panas berpindah melintasi plate pemisah kedua sirkuit.',
         'Dalam skenario FW lebih panas daripada SW, panas berpindah melalui plate 02. Gradasi warna hanya kualitatif; tidak ada hasil suhu atau kapasitas termal numerik.'),
    step('sw-in','ports',['ports','frame','plate_02','gasket_02'],
         'SW dingin masuk melalui port B bagian bawah.',
         'Sirkuit B masuk dari manifold kanan bawah menuju channel 02. Ring gasket pada channel 01 mempertahankan manifold B terpisah dari FW.', 'b_demo',[0,.15]),
    step('counterflow','gasket_02',['plate_02','gasket_02','plate_03'],
         'SW mengalir naik berlawanan arah dengan FW.',
         'Channel bersebelahan memakai arah berlawanan pada contoh single-pass ini. Dua pita tidak berarti seluruh plate pack telah dipetakan atau diuji kekedapannya.', 'b_demo',[.38,.62]),
    step('fw-out','ports',['ports','frame','plate_01','gasket_01'],
         'FW keluar melalui port A setelah melepas panas.',
         'Lintasan sirkuit A kembali ke manifold kiri bawah dan keluar dari nozzle. Perubahan warna menunjukkan pendinginan relatif, bukan temperatur terukur.', 'a_demo',[.85,1]),
    step('sw-out','ports',['ports','frame','plate_02','gasket_02'],
         'SW keluar dari port atas membawa panas.',
         'Lintasan sirkuit B menuju manifold kanan atas. Aliran FW dan SW tetap pada jalur masing-masing; tidak ada valve, pompa atau kondisi kapal aktual yang dikendalikan.', 'b_demo',[.85,1]),
    step('gasket','gasket_02',['plate_02','gasket_02','plate_03'],
         'Gasket memisahkan channel dan manifold kedua media.',
         'Gasket tepi dan ring port membatasi ruang model. Compression dimension, bahan aktual, tekanan kerja dan kebocoran belum diverifikasi; tampilan urai bukan prosedur servis.')
]}

for filename, value in [('routes.json',routes), ('flow-scope.json',scope), ('tour.json',tour)]:
    data = (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
    (ASSETS/filename).write_bytes(data)
    print(filename, hashlib.sha256(data).hexdigest())
