import type { FAQContent } from '../../src/composables/useFaqContent'

/** Shortened extract of https://impresso-project.ch/faq/data.json with its navigation. */
export const faqContent: FAQContent = {
  groups: [
    {
      title: 'Extract',
      faq: [
        {
          id: 'who-is-behind-impresso',
          title: 'Who is behind Impresso?',
          summary:
            'Impresso is a Swiss-Luxembourgish research project that brings together historians, computational linguists, designers and developers to make historical newspapers and radio archives accessible for research.',
          description: [
            '<p>The <a href="https://impresso-project.ch/project/">Impresso project</a> develops computational methods and interactive tools for exploring historical media across languages, national borders and different types of sources.</p>',
            '<p>Our <a href="https://impresso-project.ch/consortium/team/">research team</a> is based at four institutions.</p>',
            '<ul>\n  <li>The Digital Humanities Laboratory (DHLAB) at the École polytechnique fédérale de Lausanne (EPFL)</li>\n  <li>The Department of AI for Language and Speech at the University of Zurich, known until the end of 2026 as the Department of Computational Linguistics</li>\n  <li>The Luxembourg Centre for Contemporary and Digital History (C²DH) at the University of Luxembourg</li>\n  <li>The History Department at the University of Lausanne</li>\n</ul>\n<p>Our <a href="https://impresso-project.ch/consortium/associated-partners/">associated partners</a> contribute historical media collections and expertise in the preservation, management and study of cultural heritage.</p>',
            '<p><b>Funding</b></p>'
          ]
        },
        {
          id: 'which-newspapers',
          title: 'What data do you have in your corpus?',
          summary:
            'The Impresso corpus brings together historical newspapers and radio broadcasts. Open Explore → Sources to see which publications and programmes are available and which years they cover.',
          description: [
            '<p>In <a href="https://impresso-project.ch/app/sources">Sources</a>, look up a newspaper or radio programme before you start a search. If you’re comparing two periods, check how much material is available for each. Gaps in coverage can affect the trends you see.</p>',
            '<p>Our <a href="https://impresso-project.ch/consortium/associated-partners/">partner institutions</a> provide the material. The <a href="https://impresso-project.ch/datalab/corpus-overview/">Datalab corpus overview</a> gives more detail about the collections and access conditions.</p>'
          ]
        },
        {
          id: 'how-am-i-allowed-to-use-impresso-data',
          title: 'How am I allowed to use Impresso data?',
          summary:
            'How you may use Impresso data depends on the type of data, the copyright status of the material and the conditions established by our cultural heritage partners. Historical media archives may be available for research, educational or personal use. Metadata and semantic enrichments have their own licensing conditions.',
          description: [
            '<p>Impresso aims to facilitate the use of historical media archives for research, education and personal exploration, while respecting copyright and the agreements established with its cultural heritage partners.</p>',
            '<p>We encourage the <b>fair and responsible use of these resources</b>, in accordance with applicable legislation and the conditions under which they are made available.</p>',
            '<p>The guidance below concerns material obtained through Impresso. If you obtain the same historical material independently from another source, the conditions governing that source and the applicable legislation will determine how you may use it.</p>',
            '<p>Being authorised to access or download material does not automatically mean that you are authorised to use it for any purpose.</p>'
          ]
        },
        {
          id: 'how-can-i-cite-impresso',
          title: 'How should I quote and cite historical sources and the Impresso Project?',
          summary:
            'When using historical sources discovered or accessed through Impresso, acknowledge the original source, the cultural heritage institution providing it and the Impresso Project. Use <strong>Cite as</strong> to obtain bibliographic information and <strong>Share</strong> to embed public-domain newspaper articles on your website or blog.',
          description: [
            '<p>When using material from Impresso in your research, publications, teaching or other activities, please distinguish between <b>quoting</b> a historical source and <b>citing</b> it.</p>',
            '<ul>\n  <li><b>Quoting</b> means reproducing an extract from a historical source, such as a passage from a newspaper article or an excerpt from a radio broadcast.</li>\n  <li><b>Citing</b> means providing a bibliographic reference that identifies the source and allows others to locate it.</li>\n</ul>\n<p>Whenever you quote a historical source, you must also cite it. You should also cite sources that you discuss or analyse without directly quoting them.</p>',
            '<p><b>How much of a historical source may I quote?</b></p>',
            '<p>Quotations must be justified by the purpose for which they are used, such as illustrating an argument, commenting on a historical event or supporting a scientific analysis. Their length must be proportionate to that purpose.</p>'
          ]
        },
        {
          id: 'what-is-nep',
          title: 'What is named entity processing?',
          summary:
            'Named entity processing automatically identifies names in texts, classifies them into categories such as people, locations and organisations, and, where possible, links them to the particular people, places or organisations they refer to.',
          description: [
            '<p>Named entity processing helps researchers explore who and what is mentioned in historical sources, where events took place and how references to particular people, places and organisations change over time.</p>',
            '<p>Impresso uses two complementary machine learning models to perform this task.</p>',
            '<p><b>Recognising and classifying names</b></p>',
            '<p>Named entity recognition (NER) identifies names in a text and assigns them to categories.</p>'
          ]
        },
        {
          id: 'what-do-person-location-and-organisation-filters-match',
          title: 'What do the Person, Location and Organisation filters match?',
          summary:
            'These filters find content items that mention particular people, places or organisations. An entity may be mentioned only briefly, even when the main subject is something else. The Location filter refers to places mentioned in the text, regardless of where the newspaper was published.',
          description: [
            '<p>In <a href="https://impresso-project.ch/app/search">Search Text</a>, expand a filter to see the names available for your current search.</p>',
            '<p><b>Person</b></p>',
            '<p>Use <b>Person</b> to find references to individuals, such as Albert Einstein or Marie Curie. An article mentioning Einstein in a discussion of scientific developments may appear alongside articles devoted entirely to his life and work.</p>',
            '<p><b>Location</b></p>'
          ]
        },
        {
          id: 'i-have-noticed-mistakes',
          title: 'Why are there errors in transcripts and named entities?',
          summary:
            'Transcription and named entity processing are automated. Errors can occur when recognising text or speech, identifying names, assigning categories or linking names to particular entities. Compare the results with the original sources whenever possible.',
          description: [
            '<p><b>Errors in transcripts</b></p>',
            '<p>Newspaper scans may contain damaged characters, faded print, unusual typefaces or complicated layouts. These can lead to missing words, incorrect characters or text appearing in the wrong order.</p>',
            '<p>For example, if optical character recognition transcribes <i>Marie Curie</i> as <i>Marie Curle</i>, the system may fail to recognise or correctly identify her name.</p>',
            '<p><b>Why can a radio transcript be wrong even when the speech is clear?</b></p>'
          ]
        },
        {
          id: 'how-are-word-embeddings-generated',
          title: 'What are word embeddings and how can they improve my search?',
          summary:
            'Word embeddings help you discover words that occur in similar contexts. Use Add similar words to find related terms, spelling variants and possible recognition errors that you may want to include in your keyword search.',
          description: [
            '<p><b>How do word embeddings work?</b></p>',
            '<p>A word embedding represents a word as a sequence of numbers, called a vector. These representations are learned from large collections of texts.</p>',
            '<p>Words that frequently occur in similar contexts tend to have similar representations. Impresso uses this information to suggest other words that may be relevant to your search.</p>',
            '<p><b>What kinds of suggestions can I expect?</b></p>',
            '<ul>\n  <li><b>Related concepts.</b> A French search for <i>armistice</i> may suggest <i>hostilités</i> or <i>capitulation</i>.</li>\n  <li><b>Word forms and spelling variants.</b> Historical and modern forms of a word may occur in similar contexts.</li>\n  <li><b>Recognition errors.</b> Frequently misrecognised words can acquire similar representations to their correctly recognised counterparts. For example, the German word <i>Eidgenossenschaft</i> may appear as <i>Eidgenoffenschast</i> because of difficulties recognising the typeface.</li>\n</ul>\n\n<p id="add-similar-words"><b>How can I use similar words in my search?</b></p>',
            '<p>To broaden an existing keyword filter, add alternatives to it with OR.</p>',
            '<p>For example, adding <i>hostilités</i> and <i>capitulation</i> this way retrieves items containing any of the three words.</p>',
            '<p>To create a separate filter, select <b>Add similar words</b>. Enter a word, choose a language and click <b>Search</b>. Select the suggestions you want and click <b>Add to search</b>.</p>',
            '<p>The suggestions are grouped with OR in a new filter. If you keep the original <i>armistice</i> filter, the search now requires <i>armistice</i> AND (<i>hostilités</i> OR <i>capitulation</i>).</p>',
            '<p><b>Are similar words always synonyms?</b></p>',
            '<p>No. Words can occur in similar contexts while having different or even opposite meanings. For example, <i>war</i> and <i>peace</i> often appear in discussions of the same historical events. Inspect the suggestions before adding them to your search.</p>',
            '<p><b>How does this differ from Semantic search?</b></p>',
            '<p>Word suggestions help you construct a keyword query. You decide which additional words to include.</p>',
            '<p>Semantic search compares the meaning of your query with the content of passages in the corpus and can retrieve relevant material even when the same words are absent.</p>',
            '<p><b>Learn more</b></p>',
            '<ul>\n  <li>Ben Schmidt. <a href="https://benschmidt.org/post/2015-10-25-Word-Embeddings/">Word Embeddings for the Digital Humanities</a> (2015).</li>\n  <li><a href="https://fasttext.cc/index.html">fastText — Word representations</a></li>\n</ul>\n<p><b>Methods and research</b></p>',
            '<p>Firth, John Rupert (1957). “A Synopsis of Linguistic Theory 1930–1955.” In <i>Studies in Linguistic Analysis</i>. Oxford, Philological Society.</p>'
          ]
        },
        {
          id: 'text-reuse',
          title: 'What is text reuse and what can I do with it?',
          summary:
            'Text reuse occurs when the same or similar wording appears in different documents. Impresso automatically identifies repeated passages and groups them into clusters, allowing you to investigate how texts circulated, changed and reappeared over time.',
          description: [
            '<p><b>What counts as text reuse?</b></p>',
            '<p>Historical newspapers frequently published material that had already appeared elsewhere. Examples include news agency reports, articles from other newspapers, political speeches, official announcements, advertisements, literary works and quotations.</p>',
            '<p>The repeated text may comprise an entire article or only a few sentences. Versions may differ because of additions, omissions, editorial changes or errors introduced during digitisation.</p>',
            '<p><b>What are passages and clusters?</b></p>'
          ]
        },
        {
          id: 'how-text-reuse-applied',
          title: 'How does Impresso detect text reuse?',
          summary:
            'Impresso uses Passim, an open-source tool, to identify passages with similar wording across historical newspapers. Passim can detect matches despite some textual variation and OCR errors. It groups related passages into clusters.',
          description: [
            '<p><b>How does the detection work?</b></p>',
            '<p>Comparing every passage with every other passage would be computationally expensive. Passim first identifies promising matches using short sequences of words shared between documents. It then aligns the surrounding text to determine how far each match extends.</p>',
            '<p><b>Filtering recurring material</b></p>',
            '<p>In the original Impresso text reuse study, a preliminary step identified material repeated within the same newspaper over a one-month period. The researchers excluded items containing this recurring material, known as <i>boilerplate</i>, to reduce repetitive matches. Examples include standardised notices and recurring announcements.</p>'
          ]
        },
        {
          id: 'error-id',
          title: 'What is an error ID?',
          summary:
            'An error ID is a unique identifier associated with a technical error in the Impresso Web App. It helps the Impresso team investigate the problem when you report it.',
          description: [
            '<p>If an error message includes an error ID, you will find it in square brackets alongside the message.</p>',
            '<p>Click <a href="https://impresso-project.ch/app/faq#i-would-like-to-give-feedback">Send feedback</a> and select <b>Report a Problem</b>. The form may already list the error and its ID under <b>Errors that will be reported</b>.</p>',
            '<p>Describe what you were doing when the error occurred. If you report the problem by email, include the error ID or a screenshot of the error message, together with a link to the affected page.</p>',
            '<p>An error ID is different from the identifier of an article or broadcast. Mistakes in a transcription, such as incorrectly recognised words, can be reported as data issues without an error ID.</p>'
          ]
        },
        {
          id: 'how-do-search-modes-work',
          title: 'How do search modes work?',
          summary:
            'Use Keywords to search for particular words or phrases, Semantic to find passages with similar meanings, and Prompt to get help formulating your search. You can use Keywords without an account. Semantic and Prompt require you to sign in.',
          description: [
            '<p><b>Keywords</b></p>',
            '<p>Use <b>Keywords</b> when you know which words or phrases you want to find. You can combine keywords using AND, OR and NOT and narrow your results with filters.</p>',
            '<p>For example, search for <i>grippe espagnole</i> to investigate how French-language newspapers referred to the Spanish flu.</p>',
            '<p>Keyword searches rely on the machine-readable text of newspapers and radio transcripts. Historical spelling variations, optical character recognition (OCR) errors and automatic speech recognition (ASR) errors can prevent you from finding relevant items.</p>'
          ]
        },
        {
          id: 'text-reuse-filter-textReuseCluster',
          title: 'How do I explore text reuse clusters?',
          summary:
            'Open the Clusters tab to explore groups of related passages matching your search. Each result shows a sample passage and the cluster’s size, lexical overlap and time span.',
          description: [
            '<p><b>Exploring the results</b></p>',
            '<p>Enter a keyword or apply filters in <a href="https://impresso-project.ch/app/text-reuse">Text Reuse</a>. The <b>Clusters</b> tab displays one representative result per matching cluster. The <b>Passages</b> tab displays individual matching passages. The same search can therefore return many more passages than clusters.</p>',
            '<p><b>Sorting and filtering</b></p>',
            '<p>Use <b>Order by</b> to change the sequence of results. For example, start with the oldest publications or the largest clusters. To restrict which results appear, use the cluster size, lexical overlap and time span filters.</p>'
          ]
        }
      ]
    }
  ],
  navigation: {
    sections: [
      {
        id: 'getting-started',
        title: 'Getting started',
        groups: [
          {
            items: [
              {
                id: 'who-is-behind-impresso',
                label: 'About the project'
              },
              {
                id: 'which-newspapers',
                label: 'Corpus coverage'
              },
              {
                id: 'how-can-i-cite-impresso',
                label: 'Quoting and citing sources',
                shortcut: true
              }
            ]
          }
        ]
      },
      {
        id: 'access-and-use',
        title: 'Access and use',
        groups: [
          {
            title: 'Permitted uses in teaching and research',
            items: [
              {
                id: 'how-am-i-allowed-to-use-impresso-data',
                label: 'Permitted uses of Impresso data'
              }
            ]
          },
          {
            title: 'Citation and reproducibility',
            items: [
              {
                id: 'how-can-i-cite-impresso',
                label: 'Quoting and citing sources',
                aliases: ['cite a newspaper article', 'citation', 'footnote', 'reference']
              }
            ]
          }
        ]
      },
      {
        id: 'searching-the-corpus',
        title: 'Searching the corpus',
        groups: [
          {
            title: 'Search modes and queries',
            items: [
              {
                id: 'how-do-search-modes-work',
                label: 'Keywords, Semantic and Prompt',
                related: ['how-are-word-embeddings-generated']
              },
              {
                id: 'how-are-word-embeddings-generated',
                label: 'Add similar words',
                shortcut: true,
                anchor: 'add-similar-words'
              }
            ]
          },
          {
            title: 'People, places, organisations and topics',
            items: [
              {
                id: 'what-do-person-location-and-organisation-filters-match',
                label: 'Person, Location and Organisation filters',
                related: ['what-is-nep']
              }
            ]
          }
        ]
      },
      {
        id: 'data-processing-and-semantic-enrichment',
        title: 'Data processing and semantic enrichment',
        intro:
          'Impresso makes digitised newspapers and radio broadcasts searchable and adds information about their content, such as the people, places, organisations and topics mentioned. For example, Impresso can identify “Marie Curie” as a person in a newspaper article and link the mention to her Wikidata entry. Adding information like this to the transcript is called semantic enrichment. This section explains how these additional layers are generated, how reliable they are and what limitations to consider when using them for research.',
        groups: [
          {
            title: 'Named entity recognition and linking',
            items: [
              {
                id: 'what-is-nep',
                label: 'Named entity processing',
                related: ['what-do-person-location-and-organisation-filters-match']
              }
            ]
          },
          {
            title: 'Word embeddings',
            items: [
              {
                id: 'how-are-word-embeddings-generated',
                label: 'Word embeddings and similar words',
                related: ['how-do-search-modes-work']
              }
            ]
          },
          {
            title: 'Text reuse detection',
            items: [
              {
                id: 'how-text-reuse-applied',
                label: 'Detecting text reuse',
                related: ['text-reuse'],
                aliases: [
                  'grouped passages',
                  'grouping passages',
                  'passages grouped together',
                  'matching passages',
                  'clustering',
                  'text reuse detection'
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'text-reuse',
        title: 'Text reuse',
        groups: [
          {
            title: 'Exploring and comparing passages',
            items: [
              {
                id: 'text-reuse',
                label: 'What is text reuse?',
                related: ['how-text-reuse-applied']
              },
              {
                id: 'text-reuse-filter-textReuseCluster',
                label: 'Exploring clusters'
              }
            ]
          }
        ]
      },
      {
        id: 'help-and-troubleshooting',
        title: 'Help and troubleshooting',
        groups: [
          {
            title: 'Missing content and data quality',
            items: [
              {
                id: 'i-have-noticed-mistakes',
                label: 'Transcript and entity errors'
              }
            ]
          },
          {
            title: 'Feedback and technical problems',
            items: [
              {
                id: 'error-id',
                label: 'Error IDs'
              }
            ]
          }
        ]
      }
    ]
  }
}
