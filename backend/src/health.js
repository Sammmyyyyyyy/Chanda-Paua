export function healthPayload() {
  return {
    service: 'chanda-paua-api',
    status: 'ok',
    multiplayerTransport: 'peerjs-webrtc',
  };
}
