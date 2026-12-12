"""Extend existing MAN viewer route and assembly data using generated HT port paths."""
import argparse
import json
from pathlib import Path

BASIS = [{'path':'doc/documents/D01-project-guide.pdf',
          'locator':'PDF253–254, System 1. Common head outlet to HT thermostat.'}]
CIRCUIT='HT-HEAD-OUTLET'
END='HT_RETURN_TO_THERMOSTAT'


def add_routes(scope, routes, packet):
    geometry = packet['paths']['ht_outlet']
    branches=geometry['branches']
    ids=['HT_HEAD_OUT_'+i for i in branches]
    scope['circuits'][CIRCUIT]={'mode':'running','medium':'fresh_water','topology':'open',
        'inlets':ids,'outlets':[END],'source_refs':BASIS,'status':'partial'}
    for name in [*ids,END]:
        entry=packet['ports']['PORT_'+name]
        scope['ports'][name]={'owner':entry['owner'],'medium':'fresh_water','source_refs':BASIS}
        routes['ports'][name]={'owner':entry['owner'],'anchor':entry['anchor'],
                               'position_m':entry['position'],'status':'ESTIMATED'}
    def span(owner,points):
        return {'carrier':owner,'passage':'HT-fresh-water','kind':'hidden','points':points,
                'radius_m':.004,'polyline':True}
    for i,b in branches.items():
        spans=[span('FLOW-HT-HEAD-ADAPTER-'+i,[b['adapter'],b['riser'][0]]),
               span('FLOW-HT-HEAD-RISER-'+i,b['riser']),
               span('FLOW-HT-HEAD-UNION-'+i,b['union']),
               span('FLOW-HT-HEADER-SOCKET-'+i,b['socket']),
               span('FLOW-HT-OUTLET-HEADER',[b['header_in'],b['header_axis'],geometry['front_joint'][0]])]
        for tag,joint in [('FRONT','front_joint'),('RETURN','return_joint')]:
            p=geometry[joint]
            spans.extend([span('FLOW-HT-'+tag+'-FLANGE-B',p[:2]),
                          span('FLOW-HT-'+tag+'-GASKET',p[1:3]),
                          span('FLOW-HT-'+tag+'-FLANGE-A',p[2:])])
            if tag=='FRONT':spans.append(span('FLOW-HT-FRONT-DOWNLEG',geometry['downleg']))
        spans.append(span('FLOW-HT-THERMOSTAT-INTERFACE',geometry['terminal']))
        key='HT-HEAD-RETURN-'+i
        attrs={'from':'HT_HEAD_OUT_'+i,'to':END,'source_refs':BASIS,'runtime_conditions':['running']}
        scope['links'][key]={**attrs,'circuit':CIRCUIT,'direction_basis':'DOCUMENTED'}
        routes['links'][key]={**attrs,'status':'modeled','geometry_basis':'ESTIMATED','spans':spans,
            'radius_m':.004,'polyline':True,'notes':'Air tawar HT dari nipel kepala melalui kolektor bersama sampai nipel A rumah termostat. Bentuk rute estimasi. Jalur cor hulu dan pengaturan elemen termostat di luar animasi ini.'}
        scope['carrier_ids']=sorted(set(scope['carrier_ids'])|{s['carrier']for s in spans})
    add_thermostat_returns(scope,routes,packet)
    scope['reason']+=' Six head outlets feed the common collector and thermostat. Two illustrative continuations trace the B recirculation and C heat-rejection paths. Split fractions and temperatures are unmodeled.'


def add_thermostat_returns(scope,routes,packet):
    receiving=packet['paths']['ht_outlet']['receiving']
    pump=receiving['pump']
    cx,cy,cz=receiving['body_axis']
    common=[receiving['A'],[cx+.048,cy,cz],[cx+.027,cy,cz+.023],[cx,cy,cz+.026]]
    b_joint=[cx,cy-.071,cz]
    g2=receiving['G2_interface']
    g2_joint=[g2[0]+.026,g2[1],g2[2]]
    pump_port='HT_PUMP_SUCTION'
    g2_port='HT_COMMON_G2_RETURN'
    for name in (pump_port,g2_port):
        entry=packet['ports']['PORT_'+name]
        scope['ports'][name]={'owner':entry['owner'],'medium':'fresh_water','source_refs':BASIS}
        routes['ports'][name]={'owner':entry['owner'],'anchor':entry['anchor'],
                               'position_m':entry['position'],'status':'ESTIMATED'}
    scope['circuits'][CIRCUIT]['outlets']=[pump_port,g2_port]
    def span(owner,points):
        return {'carrier':owner,'passage':'HT-fresh-water','kind':'hidden',
                'points':points,'radius_m':.003,'polyline':True}
    bypass=[
        span('FLOW-HT-THERMOSTAT-BODY',common+[[cx,cy-.030,cz+.020],[cx,cy-.054,cz],b_joint]),
        span('FLOW-HT-THERMOSTAT-B-PORT',[b_joint,[cx,cy-.085,cz],receiving['B']]),
        span('FLOW-HT-BYPASS-RETURN',pump['bypass']),
        span('FLOW-HT-PUMP-MIXING-TEE',[pump['tee_in'],pump['tee_axis'],pump['tee_out']]),
        span('FLOW-HT-PUMP-SUCTION-PIPE',pump['suction']),
        span('FLOW-HT-PUMP-SUCTION-ELBOW',pump['eye_line'][:2]+[routes['ports'][pump_port]['position_m']])]
    heat_return=[
        span('FLOW-HT-THERMOSTAT-BODY',common+[[cx-.030,cy,cz+.022],[cx-.056,cy,cz],receiving['C']]),
        span('FLOW-HT-THERMOSTAT-C-RETURN',receiving['C_line']),
        span('FLOW-HT-LT-RETURN-TEE',[receiving['tee_in'],receiving['tee_axis'],g2_joint]),
        span('FLOW-HT-LT-G2-INTERFACE',[g2_joint,g2])]
    for key,target,label,spans in [
        ('HT-THERMOSTAT-B-RECIRCULATION',pump_port,'Resirkulasi ilustratif dari B ke isap pompa HT',bypass),
        ('HT-THERMOSTAT-C-HEAT-RETURN',g2_port,'Pelepasan panas ilustratif dari C melalui tee keluaran CAC ke arah G2',heat_return)]:
        attrs={'from':END,'to':target,'source_refs':BASIS,'runtime_conditions':['running'],'name':label}
        scope['links'][key]={**attrs,'circuit':CIRCUIT,'direction_basis':'DOCUMENTED'}
        routes['links'][key]={**attrs,'status':'modeled','geometry_basis':'ESTIMATED','spans':spans,
            'radius_m':.003,'polyline':True,'notes':label+'. Dua lintasan menunjukkan arah yang tersedia pada System 1. Temperatur dan proporsi aliran tidak disimulasikan.'}
        scope['carrier_ids']=sorted(set(scope['carrier_ids'])|{s['carrier'] for s in spans})


def add_group(inventory):
    ids=[row['id'] for row in inventory['parts'] if row['id'].startswith('FLOW-HT-')]
    whole={'id':'assembly-ht-head-outlet','name':'Kolektor balik air tawar HT dan enam cabang kepala',
            'object_ids':ids,'basis':'System 1 D01 p253–254. Rakitan edukasi dengan rumah katup termostatik dan tee balik bersama LT air cooler. Bentuk dan posisi sambungan merupakan estimasi.'}
    groups=[whole]
    for i in range(1,7):
        key='%02d'%i
        branch=[s for s in ids if s.endswith('-'+key) and s.startswith(
            ('FLOW-HT-HEAD-ADAPTER-','FLOW-HT-HEAD-ORING-','FLOW-HT-HEAD-RISER-','FLOW-HT-HEAD-UNION-','FLOW-HT-HEADER-SOCKET-'))]
        groups.append(dict(id='assembly-ht-head-branch-'+key,name='Cabang air HT kepala '+str(i),
                           object_ids=branch,basis=whole['basis']))
    groups.append(dict(id='assembly-ht-thermostat-receiving',name='Katup termostatik HT dan sambungan keluaran',
                       object_ids=[s for s in ids if s.startswith(('FLOW-HT-THERMOSTAT-','FLOW-HT-LT-'))],
                       basis=whole['basis']))
    groups.append(dict(id='assembly-ht-suction-return',name='Jalur resirkulasi dan isap pompa HT',
                       object_ids=[s for s in ids if s.startswith(('FLOW-HT-PUMP-','FLOW-HT-BYPASS-','FLOW-HT-LOC-'))]
                        +['INT-HT-CASING','INT-HT-COVER','INT-HT-PORT','INT-HT-IMPELLER','INT-HT-SHAFT'],
                       basis=whole['basis']))
    return groups


def main():
    parser=argparse.ArgumentParser()
    for key in ['ports','scope','routes','inventory','output']:
        parser.add_argument('--'+key,required=True,type=Path)
    args=parser.parse_args()
    read=lambda f:json.loads(f.read_text())
    scope,routes=read(args.scope),read(args.routes)
    add_routes(scope,routes,read(args.ports))
    args.output.mkdir(parents=True,exist_ok=True)
    for fname,obj in [('scope',scope),('routes',routes),('subassemblies',{'assemblies':add_group(read(args.inventory))})]:
        (args.output/(fname+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':main()
