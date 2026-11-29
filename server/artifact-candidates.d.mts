export interface ArtifactCandidate {
 readonly id:string;
 readonly productId:string;
 readonly artifactId:string;
 readonly versionId:string;
 readonly commit:string;
 readonly title:string;
 readonly category:string;
 readonly sourceUrl:string;
}
export const ARTIFACT_CANDIDATES:readonly ArtifactCandidate[];
export function artifactCandidate(productId:string,versionId?:string):ArtifactCandidate|undefined;
