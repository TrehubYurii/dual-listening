// Audio worklet for MP3 recording: forwards stereo PCM blocks to the page.
class BilingualTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = 4096;
    this.reset();
  }
  reset() {
    this.left = new Float32Array(this.size);
    this.right = new Float32Array(this.size);
    this.used = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (input && input.length) {
      const left = input[0];
      const right = input[1] || input[0];
      let offset = 0;
      while (offset < left.length) {
        const count = Math.min(left.length - offset, this.size - this.used);
        this.left.set(left.subarray(offset, offset + count), this.used);
        this.right.set(right.subarray(offset, offset + count), this.used);
        this.used += count;
        offset += count;
        if (this.used === this.size) {
          this.port.postMessage([this.left, this.right], [this.left.buffer, this.right.buffer]);
          this.reset();
        }
      }
    }
    return true;
  }
}
registerProcessor('bilingual-tap', BilingualTap);
