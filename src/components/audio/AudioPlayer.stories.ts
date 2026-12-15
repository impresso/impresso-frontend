import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { expect, waitFor } from "storybook/test";
import { onUnmounted } from "vue";
import AudioPlayer from "./AudioPlayer.vue";

const meta: Meta<typeof AudioPlayer> = {
  title: "Components/AudioPlayer",
  component: AudioPlayer,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "A simple audio player component built with Vue 3.5.x Composition API that uses the HTML audio tag.",
      },
    },
  },
  argTypes: {
    src: {
      control: "text",
      description: "URL of the audio file to play",
    },
    authToken: {
      control: "text",
      description:
        "Bearer token for authorization when fetching audio chunks (enables authenticated streaming)",
    },
    autoplay: {
      control: "boolean",
      description: "Whether to start playing automatically when loaded",
    },
    loop: {
      control: "boolean",
      description: "Whether to loop the audio when it ends",
    },
    disabled: {
      control: "boolean",
      description: "Whether playback and audio controls are disabled",
    },
    // Events
    onPlay: {
      action: "play",
      description: "Emitted when audio starts playing",
    },
    onPause: {
      action: "pause",
      description: "Emitted when audio is paused",
    },
    onEnded: {
      action: "ended",
      description: "Emitted when audio playback ends",
    },
    onError: {
      action: "error",
      description: "Emitted when an error occurs",
    },
    onTimeupdate: {
      action: "timeupdate",
      description: "Emitted when current time updates",
    },
  },
  args: {
    autoplay: false,
    loop: false,
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// Sample audio URL for demo purposes
const sampleAudioUrl =
  "https://www.soundjay.com/misc/sounds/bell-ringing-05.wav";

export const Default: Story = {
  args: {
    src: sampleAudioUrl,
  },
};

export const PlaybackAnimation: Story = {
  render: (args) => ({
    components: { AudioPlayer },
    setup() {
      // A local, ten-second silent WAV keeps the interaction independent of a remote service.
      const sampleRate = 8000;
      const samples = sampleRate * 10;
      const buffer = new ArrayBuffer(44 + samples);
      const bytes = new Uint8Array(buffer);
      const header = new DataView(buffer);
      const writeText = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i++) bytes[offset + i] = text.charCodeAt(i);
      };
      writeText(0, "RIFF");
      header.setUint32(4, 36 + samples, true);
      writeText(8, "WAVEfmt ");
      header.setUint32(16, 16, true);
      header.setUint16(20, 1, true);
      header.setUint16(22, 1, true);
      header.setUint32(24, sampleRate, true);
      header.setUint32(28, sampleRate, true);
      header.setUint16(32, 1, true);
      header.setUint16(34, 8, true);
      writeText(36, "data");
      header.setUint32(40, samples, true);
      bytes.fill(128, 44);
      const src = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
      onUnmounted(() => URL.revokeObjectURL(src));
      return { args, src };
    },
    template: '<AudioPlayer v-bind="args" :src="src" />',
  }),
  play: async ({ canvas, userEvent }) => {
    const play = canvas.getByRole("button", { name: "Play" });
    const antenna = play.querySelector(".antenna-signal");
    if (!antenna) throw new Error("Antenna icon not found");
    await expect(antenna).not.toHaveClass("is-playing");
    await userEvent.click(play);
    const pause = await canvas.findByRole("button", { name: "Pause" });
    await expect(antenna).toHaveClass("is-playing");
    await userEvent.click(pause);
    await expect(antenna).not.toHaveClass("is-playing");
    await waitFor(() => expect(getComputedStyle(antenna).transform).toBe("none"));
  },
};

export const WithAutoplay: Story = {
  args: {
    src: sampleAudioUrl,
    autoplay: true,
  },
  parameters: {
    docs: {
      description: {
        story: "Audio player that starts playing automatically when loaded.",
      },
    },
  },
};

export const WithLoop: Story = {
  args: {
    src: sampleAudioUrl,
    loop: true,
  },
  parameters: {
    docs: {
      description: {
        story: "Audio player that loops the audio when it ends.",
      },
    },
  },
};

export const Disabled: Story = {
  args: {
    src: sampleAudioUrl,
    disabled: true,
    enableVolumeControls: true,
  },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) {
      await expect(button).toBeDisabled();
    }
    for (const slider of canvas.getAllByRole("slider")) {
      await expect(slider).toBeDisabled();
    }
    await expect(
      canvas
        .getByRole("button", { name: "Playback disabled" })
        .querySelector(".Icon_lock"),
    ).toBeInTheDocument();
  },
  parameters: {
    docs: {
      description: {
        story: "Audio player with playback, seeking, and volume controls disabled.",
      },
    },
  },
};

export const NoSource: Story = {
  args: {
    src: "",
  },
  parameters: {
    docs: {
      description: {
        story: "Audio player with no source - shows disabled state.",
      },
    },
  },
};

export const CustomAudioFile: Story = {
  args: {
    src: "",
  },
  parameters: {
    docs: {
      description: {
        story: "You can provide your own audio file URL in the src prop.",
      },
    },
  },
};

// Interactive story for testing different audio formats
export const Playground: Story = {
  args: {
    src: sampleAudioUrl,
    autoplay: false,
    loop: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          "Interactive playground to test different audio player configurations.",
      },
    },
  },
};
