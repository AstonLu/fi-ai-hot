#!/usr/bin/env bash
# One-time Google Cloud setup so GitHub Actions (.github/workflows/deploy.yml) can deploy to the VM
# through Workload Identity Federation, with no stored key. Safe to run again.
# Run where gcloud is signed in as a project owner, e.g. Cloud Shell:
#   git clone https://github.com/AstonLu/fi-ai-hot.git && bash fi-ai-hot/deploy/gce/github-deploy-setup.sh
# Only main's deploy workflow in this repository can use the identity, and it can only manage this one VM.
set -euo pipefail

PROJECT=${PROJECT:-fi-ai-hot}
ZONE=${ZONE:-us-west1-b}
VM=${VM:-intel}
REPO=${REPO:-AstonLu/fi-ai-hot}
POOL=github
PROVIDER=fi-ai-hot
SA_NAME=github-deploy
SA="$SA_NAME@$PROJECT.iam.gserviceaccount.com"

quiet() { "$@" >/dev/null 2>&1; }

gcloud config set project "$PROJECT" --quiet >/dev/null
NUM=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --quiet

quiet gcloud iam workload-identity-pools describe "$POOL" --location=global ||
  gcloud iam workload-identity-pools create "$POOL" --location=global --display-name="GitHub Actions" --quiet

CONDITION="assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref.startsWith('$REPO/.github/workflows/deploy.yml@')"
MAPPING="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref"
if quiet gcloud iam workload-identity-pools providers describe "$PROVIDER" --location=global --workload-identity-pool="$POOL"; then
  gcloud iam workload-identity-pools providers update-oidc "$PROVIDER" --location=global --workload-identity-pool="$POOL" \
    --attribute-mapping="$MAPPING" --attribute-condition="$CONDITION" --quiet
else
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --location=global --workload-identity-pool="$POOL" \
    --display-name="GitHub $REPO" --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="$MAPPING" --attribute-condition="$CONDITION" --quiet
fi

quiet gcloud iam service-accounts describe "$SA" ||
  gcloud iam service-accounts create "$SA_NAME" --display-name="GitHub deploy" --quiet

# GitHub's identity may act as the deploy account.
gcloud iam service-accounts add-iam-policy-binding "$SA" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/$POOL/attribute.repository/$REPO" \
  --quiet >/dev/null
# The deploy account may add a short-lived SSH key to this VM only, and read the project to find it.
gcloud compute instances add-iam-policy-binding "$VM" --zone="$ZONE" \
  --member="serviceAccount:$SA" --role=roles/compute.instanceAdmin.v1 --quiet >/dev/null
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" \
  --role=roles/compute.viewer --condition=None --quiet >/dev/null
# Changing metadata on a VM that runs as a service account needs permission to act as that account.
VM_SA=$(gcloud compute instances describe "$VM" --zone="$ZONE" --format='value(serviceAccounts[0].email)')
if [ -n "$VM_SA" ]; then
  gcloud iam service-accounts add-iam-policy-binding "$VM_SA" --member="serviceAccount:$SA" \
    --role=roles/iam.serviceAccountUser --quiet >/dev/null
fi

echo
echo "Done. GCP project number: $NUM"
echo "Put it in GCP_PROJECT_NUMBER in .github/workflows/deploy.yml."
