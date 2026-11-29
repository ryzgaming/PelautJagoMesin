import {modelAsset} from '../../server/artifact-gateway';
export const onRequest: PagesFunction<{ASSETS:Fetcher}> = ({request,env}) => modelAsset(request,env);
