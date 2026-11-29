import {modelSession} from '../../server/artifact-gateway';
export const onRequest: PagesFunction<{ASSETS:Fetcher}> = ({request,env}) => modelSession(request,env);
