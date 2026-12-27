#!/usr/bin/env bash
# Run from an interactive Linux/WSL terminal. Push exactly the reviewed local revision.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if ! git diff --quiet HEAD || [[ -n "$(git ls-files --others --exclude-standard -- backend/src packages/shared/src)" ]]; then
  echo 'Commit the release code before tagging an image.' >&2
  exit 1
fi

region=${AWS_REGION:-ap-south-1}
repository=${1:-keepitbalance-api}
revision=$(git rev-parse HEAD)
local_image=keepitbalance:"$revision"
docker build --platform linux/amd64 --provenance=false --sbom=false -t "$local_image" .

# Keep the console session and Docker registry login out of both the repo and the user's default profiles.
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
mkdir "$scratch/aws" "$scratch/docker"
aws_cli=(docker run --rm --user "$(id -u):$(id -g)" -v "$scratch/aws:/aws" -e HOME=/aws -e AWS_REGION="$region")
# Official AWS CLI v2 image, pinned to the tested manifest.
cli_image=public.ecr.aws/aws-cli/aws-cli@sha256:907b541299a1205cec6fb80ac7c4aec3c7bff7159b1cf5e2241a03fe253e60a1
aws() {
  "${aws_cli[@]}" "$cli_image" "$@"
}

"${aws_cli[@]}" -it "$cli_image" login --remote
trap 'aws logout --all >/dev/null || true; rm -rf "$scratch"' EXIT
uri=$(aws ecr describe-repositories --repository-names "$repository" --query 'repositories[0].repositoryUri' --output text)
echo "Target: $uri:$revision"
read -rp "Confirm this is your repository in $region. Type push to continue: " confirmation
[[ "$confirmation" == push ]] || exit 1

aws ecr get-login-password | docker --config "$scratch/docker" login --username AWS --password-stdin "${uri%%/*}"
docker tag "$local_image" "$uri:$revision"
docker --config "$scratch/docker" push "$uri:$revision"
digest=$(aws ecr describe-images --repository-name "$repository" --image-ids imageTag="$revision" --query 'imageDetails[0].imageDigest' --output text)
[[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]]
echo "ImageUri=$uri@$digest"
