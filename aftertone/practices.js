/*
 * Aftertone practices — Springtime Wishes.
 * Research informs the listening intentions and the stated limits below.
 * Bowl tunings, mixtures, effect levels and session lengths are STW curation;
 * they are not validated treatment doses or organ-specific resonances.
 * The modern paced-breath exercise is separate from natural-breath Zen practice.
 */
(function () {
  'use strict';

  const sources = [
    {
      id: 'plum-bell',
      url: 'https://plumvillage.app/how-and-why-to-use-the-mindfulness-bell-on-the-plum-village-app/',
      title: 'Plum Village — The Bell of Mindfulness',
      kind: {en: 'Contemplative practice', es: 'Práctica contemplativa'},
      note: {
        en: 'The bell invites a pause and three mindful breaths, without prescribing a particular pitch.',
        es: 'La campana invita a hacer una pausa y tomar tres respiraciones conscientes, sin indicar un tono específico.'
      }
    },
    {
      id: 'soto-zazen',
      url: 'https://sotozen.com/eng/zazen/howto/index.html',
      title: 'Sōtō Zen — How to do Zazen',
      kind: {en: 'Contemplative practice', es: 'Práctica contemplativa'},
      note: {
        en: 'Official zazen instructions emphasize a comfortable upright posture, softly open eyes and natural breathing.',
        es: 'Las instrucciones oficiales de zazen proponen una postura erguida y cómoda, ojos entreabiertos y respiración natural.'
      }
    },
    {
      id: 'plum-body',
      url: 'https://web.plumvillage.app/meditations/deep-relaxation',
      title: 'Plum Village — Deep Relaxation',
      kind: {en: 'Contemplative practice', es: 'Práctica contemplativa'},
      note: {
        en: 'A body scan moves attention through the body to notice and release held tension, including before sleep.',
        es: 'El recorrido corporal lleva la atención por el cuerpo para percibir y soltar tensión, también antes de dormir.'
      }
    },
    {
      id: 'breath6',
      url: 'https://pubmed.ncbi.nlm.nih.gov/39864026/',
      title: 'Marchant et al. — Breathing conditions, HRV, CO₂ and mood (2025)',
      kind: {en: 'Comparative human study', es: 'Estudio comparativo en personas'},
      note: {
        en: 'In 84 students, six breaths a minute increased variation between heartbeats; mood changes were not clear and some over-breathing occurred.',
        es: 'En 84 estudiantes, seis respiraciones por minuto aumentaron la variación entre latidos; no hubo cambios claros de ánimo y se observó algo de sobreventilación.'
      }
    },
    {
      id: 'bb-pilot',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12597119/',
      title: 'Chen et al. — Binaural beats, affect and digit span (2025)',
      kind: {en: 'Small randomized study', es: 'Estudio aleatorizado pequeño'},
      note: {
        en: 'An exploratory analysis in 63 people suggested lower reported stress at 10 Hz, without clear memory or bodily effects.',
        es: 'Un análisis exploratorio en 63 personas sugirió menor estrés percibido con 10 Hz, sin efectos claros en memoria o respuestas corporales.'
      }
    },
    {
      id: 'sleep-theta',
      url: 'https://pubmed.ncbi.nlm.nih.gov/31433343/',
      title: 'Bang et al. — Binaural auditory beats for subclinical insomnia (2019)',
      kind: {en: 'Randomized controlled trial', es: 'Ensayo controlado aleatorizado'},
      note: {
        en: 'In a two-week trial with 43 completers, adding theta binaural beats to music did not clearly improve sleep more than music alone.',
        es: 'En un ensayo de dos semanas con 43 participantes, añadir pulsos binaurales theta a música no mejoró claramente el sueño frente a la música sola.'
      }
    },
    {
      id: 'beta18',
      url: 'https://pubmed.ncbi.nlm.nih.gov/38044462/',
      title: 'Kim et al. — Binaural beats and auditory sentence comprehension (2024)',
      kind: {en: 'Randomized controlled trial', es: 'Ensayo controlado aleatorizado'},
      note: {
        en: 'In 60 young adults, ten minutes of 18 Hz listening within music improved a specific sentence-comprehension task.',
        es: 'En 60 adultos jóvenes, diez minutos de escucha con 18 Hz dentro de música mejoraron una tarea específica de comprensión de oraciones.'
      }
    }
  ];

  const programs = [
    {
      id: 'return',
      name: {en: 'return', es: 'volver'},
      purpose: {en: 'Arrive in the present.', es: 'Volver al presente.'},
      attention: {en: 'hands · contact', es: 'manos · contacto'},
      instruction: {
        en: 'Let your hands rest. When the bowl sounds, take three unhurried breaths, then listen as the tone fades.',
        es: 'Deja descansar las manos. Cuando suene el cuenco, toma tres respiraciones tranquilas y escucha cómo se desvanece el sonido.'
      },
      evidence: {en: 'Use the bell as a moment to pause and return to your breathing.', es: 'Usa la campana como una pausa para volver a tu respiración.'},
      notes: {
        en: 'Plum Village uses this gesture for mindful attention; Sōtō Zen encourages natural breathing. The pitch of the bowl is an artistic choice.',
        es: 'Plum Village utiliza este gesto para cultivar la atención; Sōtō Zen propone respirar con naturalidad. El tono del cuenco es una elección sonora.'
      },
      minutes: 3,
      settings: {"frequency": 305, "force": 66, "resonance": 18, "space": 58, "echo": 30, "interval": 30},
      binaural: null,
      opening: {"duration": 6, "cues": [{"type": "strike", "at": 0, "level": 0.95, "attack": 0.012, "softness": 0.1}]},
      arrival: {"en": "One clear strike, left to resonate.", "es": "Un golpe claro que deja espacio a la resonancia."},
      breath: null,
      sourceIds: ['plum-bell', 'soto-zazen']
    },
    {
      id: 'release',
      name: {en: 'release', es: 'soltar'},
      purpose: {en: 'Notice held tension.', es: 'Percibir la tensión.'},
      attention: {en: 'jaw · shoulders', es: 'mandíbula · hombros'},
      instruction: {
        en: 'Let your jaw loosen and your shoulders settle. Breathe naturally, returning to these sensations with each sound.',
        es: 'Afloja la mandíbula y deja descansar los hombros. Respira con naturalidad y vuelve a estas sensaciones con cada sonido.'
      },
      evidence: {en: 'Notice where tension is held, then let those areas rest.', es: 'Observa dónde sostienes tensión y permite que esas zonas descansen.'},
      notes: {
        en: 'The body scan in Plum Village guides attention through the body. A lower bowl register accompanies this attention; it does not treat a specific body part.',
        es: 'El recorrido corporal de Plum Village lleva la atención por el cuerpo. Un registro grave del cuenco acompaña esa atención; no trata una parte específica del cuerpo.'
      },
      minutes: 5,
      settings: {"frequency": 220, "force": 54, "resonance": 20, "space": 70, "echo": 20, "interval": 26},
      binaural: null,
      opening: {"duration": 11, "cues": [{"type": "swell", "at": 0, "level": 0.82, "attack": 3, "hold": 2, "release": 6, "softness": 0.55}]},
      arrival: {"en": "A low, rubbed tone gathers slowly.", "es": "Un tono grave crece lentamente con la fricción."},
      breath: null,
      sourceIds: ['plum-body']
    },
    {
      id: 'steady',
      name: {en: 'steady', es: 'ritmo'},
      purpose: {en: 'Practice a gentle breathing pace.', es: 'Practicar un ritmo respiratorio suave.'},
      attention: {en: 'breath · abdomen', es: 'respiración · abdomen'},
      instruction: {
        en: 'Breathe in for four seconds and out for six, without holding. Keep each breath small and easy; return to natural breathing if the pace feels strained.',
        es: 'Inhala cuatro segundos y exhala seis, sin retener. Respira suave y sin llenar de más; vuelve a tu ritmo natural si tienes que esforzarte.'
      },
      evidence: {en: 'Follow the gentle breathing pace. In one study, six breaths a minute increased natural variation in the time between heartbeats.', es: 'Sigue el ritmo suave de respiración. En un estudio, seis respiraciones por minuto aumentaron la variación natural del tiempo entre latidos.'},
      notes: {
        en: 'This finding concerns breathing, not bowl pitch. Mood changes were not clear; the guide does not measure your heart.',
        es: 'Ese resultado corresponde a la respiración, no al tono del cuenco. No hubo cambios claros de ánimo; la guía no mide tu corazón.'
      },
      minutes: 6,
      settings: {"frequency": 240, "force": 50, "resonance": 12, "space": 42, "echo": 14, "interval": 10},
      binaural: null,
      opening: {"duration": 10, "cues": [{"type": "strike", "at": 0, "level": 0.7, "attack": 0.08, "softness": 0.45}, {"type": "strike", "at": 4, "level": 0.48, "attack": 0.16, "softness": 0.65}]},
      arrival: {"en": "Two gentle cues open the first breath cycle.", "es": "Dos sonidos suaves acompañan el primer ciclo respiratorio."},
      breath: {inhale: 4, exhale: 6},
      sourceIds: ['breath6']
    },
    {
      id: 'alpha',
      name: {en: 'alpha', es: 'alfa'},
      purpose: {en: 'Explore quiet attention.', es: 'Explorar una atención tranquila.'},
      attention: {en: 'breath · whole body', es: 'respiración · cuerpo'},
      instruction: {
        en: 'Use headphones and sit comfortably. Let your breath stay natural; notice how settled you feel before and after listening.',
        es: 'Usa audífonos y siéntate con comodidad. Deja la respiración natural; observa cómo te sientes antes y después de escuchar.'
      },
      evidence: {en: 'Listen and notice how you feel afterward. A small study found a possible reduction in reported stress at 10 Hz.', es: 'Escucha y observa cómo te sientes después. Un estudio pequeño encontró una posible reducción del estrés percibido con 10 Hz.'},
      notes: {
        en: 'That early result is uncertain and did not test this bowl mixture.',
        es: 'Es un resultado preliminar e incierto; no se estudió esta mezcla con cuenco.'
      },
      minutes: 10,
      settings: {"frequency": 256, "force": 57, "resonance": 18, "space": 64, "echo": 24, "interval": 30},
      binaural: {"carrier": 340, "beat": 10, "level": 0.2},
      opening: {"duration": 10, "cues": [{"type": "strike", "at": 3, "level": 0.65, "attack": 0.55, "softness": 0.7}]},
      arrival: {"en": "The binaural tone arrives first; the bowl follows.", "es": "Primero llega el tono binaural; después, el cuenco."},
      breath: null,
      sourceIds: ['bb-pilot']
    },
    {
      id: 'drift',
      name: {en: 'drift', es: 'deriva'},
      purpose: {en: 'Explore open listening.', es: 'Explorar la escucha libre.'},
      attention: {en: 'hands · surrounding space', es: 'manos · espacio'},
      instruction: {
        en: 'Use headphones and let your hands rest. Follow the texture without trying to reach a particular state; stop if it feels unsettling.',
        es: 'Usa audífonos y deja descansar las manos. Sigue la textura sin buscar un estado específico; detén la sesión si te inquieta.'
      },
      evidence: {en: 'Follow the sound without trying to reach a particular state. This 6 Hz texture is exploratory.', es: 'Sigue el sonido sin intentar alcanzar un estado específico. Esta textura de 6 Hz es exploratoria.'},
      notes: {
        en: 'The cited research did not establish stress relief or a sleep benefit. The bowl mixture is an STW composition.',
        es: 'La investigación citada no demostró una reducción del estrés ni beneficios para dormir. La mezcla con cuenco es una composición de STW.'
      },
      minutes: 8,
      settings: {"frequency": 196, "force": 48, "resonance": 20, "space": 76, "echo": 30, "interval": 36},
      binaural: {"carrier": 248, "beat": 6, "level": 0.18},
      opening: {"duration": 14, "cues": [{"type": "swell", "at": 1, "level": 0.86, "attack": 4, "hold": 3, "release": 6, "softness": 0.6}]},
      arrival: {"en": "A long, low swell opens into space.", "es": "Una resonancia grave crece y se extiende lentamente."},
      breath: null,
      sourceIds: ['bb-pilot', 'sleep-theta']
    },
    {
      id: 'focus',
      name: {en: 'focus', es: 'enfoque'},
      purpose: {en: 'Pause before one chosen task.', es: 'Hacer una pausa antes de una tarea.'},
      attention: {en: 'gaze · posture', es: 'mirada · postura'},
      instruction: {
        en: 'Use headphones with your gaze relaxed. Listen, then begin one task; notice whether staying with it feels different.',
        es: 'Usa audífonos y relaja la mirada. Escucha y después comienza una tarea; observa si cambia tu facilidad para mantenerte en ella.'
      },
      evidence: {en: 'Use the session as a pause before one task. A small trial found better sentence comprehension after 18 Hz listening with music.', es: 'Usa la sesión como una pausa antes de una tarea. Un ensayo pequeño encontró mejor comprensión de oraciones después de escuchar 18 Hz con música.'},
      notes: {
        en: 'That narrow result does not establish improved concentration generally or validate this bowl mixture.',
        es: 'Ese resultado específico no demuestra una mejora general de la concentración ni valida esta mezcla con cuenco.'
      },
      minutes: 10,
      settings: {"frequency": 294, "force": 64, "resonance": 14, "space": 44, "echo": 18, "interval": 22},
      binaural: {"carrier": 392, "beat": 18, "level": 0.22},
      opening: {"duration": 7, "cues": [{"type": "strike", "at": 0, "level": 0.8, "attack": 0.02, "softness": 0.15}, {"type": "strike", "at": 2.4, "level": 0.5, "attack": 0.04, "softness": 0.3}]},
      arrival: {"en": "A clear strike and a quieter reply.", "es": "Un golpe claro y una respuesta más tenue."},
      breath: null,
      sourceIds: ['beta18']
    },
    {
      id: 'sleep',
      name: {en: 'sleep', es: 'dormir'},
      purpose: {en: 'Settle before sleep.', es: 'Descansar antes de dormir.'},
      attention: {en: 'whole body · contact', es: 'cuerpo · contacto'},
      instruction: {
        en: 'Lie down comfortably. Let your jaw soften and your shoulders rest. Follow the sound while breathing naturally. There is nothing to complete.',
        es: 'Recuéstate con comodidad. Afloja la mandíbula y deja descansar los hombros. Sigue el sonido mientras respiras naturalmente. No hay nada que completar.'
      },
      evidence: {en: 'Let attention move gently through the body before bed. This follows the body-scan practice in Plum Village.', es: 'Deja que la atención recorra suavemente el cuerpo antes de dormir. Esta práctica sigue el recorrido corporal de Plum Village.'},
      notes: {
        en: 'The low bowl tone is a sound choice, and this mixture has not been tested as a treatment for insomnia.',
        es: 'El tono grave acompaña el descanso; esta mezcla no es un tratamiento probado para el insomnio.'
      },
      minutes: 15,
      settings: {"frequency": 164, "force": 38, "resonance": 20, "space": 70, "echo": 10, "interval": 40},
      binaural: null,
      opening: {"duration": 20, "cues": [{"type": "swell", "at": 0, "level": 0.74, "attack": 6, "hold": 4, "release": 10, "softness": 0.8}]},
      arrival: {"en": "A slow, soft arrival. No closing bell.", "es": "Una entrada lenta y suave. Sin campana al terminar."},
      breath: null,
      sourceIds: ['plum-body', 'sleep-theta']
    }
  ];

  window.AftertonePractices = {programs, sources};
})();
