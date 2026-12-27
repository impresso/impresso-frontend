# Impresso Web App documentation · Proposed mapping

All 73 published questions have one primary location. The number in the source column gives the original position in the English feed. Follow a question to preview it in the adjacent HTML file. The sidebar labels and related links are proposals. Titles, answer text and case-sensitive IDs come from the feed.

| Section | Questions | Subsections |
|---|---:|---:|
| 1. Getting started | 3 | — |
| 2. Access and use | 17 | 5 |
| 3. Searching the corpus | 19 | 7 |
| 4. Collections and export | 5 | 2 |
| 5. Inspect & Compare | 3 | — |
| 6. Data processing and semantic enrichment | 12 | 7 |
| 7. Text reuse | 9 | 3 |
| 8. Help and troubleshooting | 5 | 2 |

## Editorial decisions and open points

- Keep Getting started and Inspect & Compare flat. Group the other sections only where it helps readers scan neighbouring questions.
- Put filters and using topics under Searching. Connect them to recognition, linking, models and labels under Data processing. Cross-links work in both directions.
- Keep the combined word embeddings answer under methods. Link to it from search modes and empty results. A later practical question on Add similar words could separate those tasks.
- Move the single Glossary entry on reading time beside transcript length. Move missing content, transcript errors, feedback and error IDs into Help. Keep access restrictions under Access and use.
- Introduce text reuse with the practical workflow. Keep detection under methods. Keep CSV export distinct from rights and bulk downloads.
- The app supplies the version answer separately. In production place it after Error IDs in Help and preserve `version-of-impresso`. It is outside the 73 and omitted from this offline preview.
- Split Access and use into five subsections. Start with the data and access rights, then distinguish how to get access from what readers may do with the material. Connect citation and reproducibility to downloads and export.
- Place keyword syntax beside AND, OR and NOT. Link it to the Python library and keep semantic filtering in the existing search modes answer.
- Include only the published answers. Recheck the text reuse workflow and cluster counts after the pending application changes reach production.
- The introduction to section 6 is proposed editorial text. The published answers are unchanged. Keep existing website URLs working through aliases or redirects if group paths change.


## 1. Getting started

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [Who is behind Impresso?](impresso-faq.html#who-is-behind-impresso) | About the project | 1 · About the Impresso project | `who-is-behind-impresso` | 3 |
| [What data do you have in your corpus?](impresso-faq.html#which-newspapers) | Corpus coverage | 2 · About the Impresso project | `which-newspapers` | 21 |
| [What is the Impresso Datalab?](impresso-faq.html#what-impresso-datalab) | The Impresso Datalab | 3 · About the Impresso project | `what-impresso-datalab` | 1, 19 |

## 2. Access and use

### Data and access rights

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How does access to the Impresso corpus work?](impresso-faq.html#how-can-i-get-access) | How access works | 4 · Access to and Use of the Impresso Corpus | `how-can-i-get-access` | 6, 7, 9 |
| [What types of data does Impresso provide?](impresso-faq.html#what-do-you-mean-by-impresso-material) | Types of Impresso data | 5 · Access to and Use of the Impresso Corpus | `what-do-you-mean-by-impresso-material` | 6, 18 |
| [What is the difference between the Public Data Domain and the Protected Data Domain?](impresso-faq.html#what-are-the-copyrights) | Public and protected data | 6 · Access to and Use of the Impresso Corpus | `what-are-the-copyrights` | 4, 5, 13 |
| [What is the difference between exploring and retrieving data?](impresso-faq.html#what-is-the-difference-between-exploring-and-retrieving-data) | Exploring and retrieving data | 7 · Access to and Use of the Impresso Corpus | `what-is-the-difference-between-exploring-and-retrieving-data` | 4, 12, 18 |

### Accounts, plans and permissions

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How do I create an Impresso account?](impresso-faq.html#how-do-i-create-an-impresso-account) | Creating an account | 8 · Access to and Use of the Impresso Corpus | `how-do-i-create-an-impresso-account` | 9, 10 |
| [What can I access with each user plan?](impresso-faq.html#what-can-i-access-with-each-user-plan) | User plans and permissions | 9 · Access to and Use of the Impresso Corpus | `what-can-i-access-with-each-user-plan` | 4, 8, 10, 12 |
| [How do I request a change of user plan?](impresso-faq.html#how-do-i-request-a-change-of-user-plan) | Changing your plan | 10 · Access to and Use of the Impresso Corpus | `how-do-i-request-a-change-of-user-plan` | 8, 9, 11 |
| [How do I request additional access from a partner institution?](impresso-faq.html#how-do-i-request-additional-access-from-a-partner-institution) | Partner access and Special Membership | 11 · Access to and Use of the Impresso Corpus | `how-do-i-request-additional-access-from-a-partner-institution` | 10, 12 |
| [Why can I find an item but not read its transcript, see its scan or play its audio?](impresso-faq.html#why-is-access-to-an-item-restricted) | Restricted text, scans and audio | 12 · Access to and Use of the Impresso Corpus | `why-is-access-to-an-item-restricted` | 7, 9, 11, 22 |

### Permitted uses in teaching and research

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How am I allowed to use Impresso data?](impresso-faq.html#how-am-i-allowed-to-use-impresso-data) | Permitted uses of Impresso data | 13 · Access to and Use of the Impresso Corpus | `how-am-i-allowed-to-use-impresso-data` | 6, 14, 15, 16 |
| [Can I use Impresso in the classroom?](impresso-faq.html#can-i-use-impresso-interface-in-the-classroom) | Classroom use | 14 · Access to and Use of the Impresso Corpus | `can-i-use-impresso-interface-in-the-classroom` | 13, 17 |
| [Can I use Impresso data for computational research?](impresso-faq.html#can-i-use-impresso-data-for-computational-research) | Computational research | 15 · Access to and Use of the Impresso Corpus | `can-i-use-impresso-data-for-computational-research` | 13, 16, 19, 20 |
| [Can I use Impresso data to train and apply AI models?](impresso-faq.html#can-i-use-impresso-data-to-train-and-apply-ai-models) | Training and applying AI models | 16 · Access to and Use of the Impresso Corpus | `can-i-use-impresso-data-to-train-and-apply-ai-models` | 13, 15, 20 |

### Downloads and API access

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What can I download and what restrictions apply?](impresso-faq.html#am-i-allowed-to-automatically-mass-download-newspaper-images-and-texts) | Downloads and restrictions | 18 · Access to and Use of the Impresso Corpus | `am-i-allowed-to-automatically-mass-download-newspaper-images-and-texts` | 5, 7, 19, 62 |
| [How can I access the Impresso API and Python library?](impresso-faq.html#do-you-have-an-api) | API and Python library | 19 · Access to and Use of the Impresso Corpus | `do-you-have-an-api` | 3, 15, 18, 43 |

### Citation and reproducibility

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How should I quote and cite historical sources and the Impresso Project?](impresso-faq.html#how-can-i-cite-impresso) | Quoting and citing sources | 17 · Access to and Use of the Impresso Corpus | `how-can-i-cite-impresso` | 14, 20, 55 |
| [How can I share my research data and make my analyses reproducible?](impresso-faq.html#how-can-i-share-my-research-data-and-make-my-analyses-reproducible) | Sharing data and reproducing analyses | 20 · Access to and Use of the Impresso Corpus | `how-can-i-share-my-research-data-and-make-my-analyses-reproducible` | 15, 16, 17, 62 |

## 3. Searching the corpus

### Search modes and queries

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How do search modes work?](impresso-faq.html#how-do-search-modes-work) | Keywords, Semantic and Prompt | 56 · Search Features | `how-do-search-modes-work` | 42, 37, 43, 47 |
| [Which query syntax can I use in keyword searches?](impresso-faq.html#which-query-syntax-can-i-use) | Keyword query syntax | 43 · Search Features | `which-query-syntax-can-i-use` | 19, 42, 56, 44 |
| [How do I make AND, OR and NOT queries?](impresso-faq.html#how-to-make-and-and-or-queries) | AND, OR and NOT | 42 · Search Features | `how-to-make-and-and-or-queries` | 56, 44, 43 |
| [Why does my search return no results?](impresso-faq.html#why-does-my-search-return-no-results) | Searches with no results | 44 · Search Features | `why-does-my-search-return-no-results` | 42, 37, 43 |

### Search filters

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How do I restrict a search to a date range?](impresso-faq.html#how-do-i-restrict-a-search-to-a-date-range) | Date ranges | 48 · Search Features | `how-do-i-restrict-a-search-to-a-date-range` | 50 |
| [How do Media source, Provider, Media type and Source medium differ?](impresso-faq.html#how-do-media-source-provider-media-type-and-source-medium-differ) | Sources, providers and media types | 49 · Search Features | `how-do-media-source-provider-media-type-and-source-medium-differ` | 27 |
| [What is the OCR quality filter and why use it?](impresso-faq.html#What-does-OCR-filter-mean) | Filtering by OCR quality | 25 · Data Processing and Text Analysis | `What-does-OCR-filter-mean` | 26 |
| [How can I filter results by transcript length?](impresso-faq.html#filter-range) | Transcript length | 52 · Search Features | `filter-range` | 57 |
| [How is reading time calculated?](impresso-faq.html#what-is-reading-time) | Reading time | 57 · Glossary | `what-is-reading-time` | 52 |
| [Why are some of my search filters ignored?](impresso-faq.html#how-search-work-with-search-filters) | Ignored filters | 47 · Search Features | `how-search-work-with-search-filters` | 54, 46, 28, 56 |

### People, places, organisations and topics

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What do the Person, Location and Organisation filters match?](impresso-faq.html#what-do-person-location-and-organisation-filters-match) | Person, Location and Organisation filters | 31 · Data Processing and Text Analysis | `what-do-person-location-and-organisation-filters-match` | 29, 30 |
| [How can I interpret and use topics?](impresso-faq.html#how-to-read-the-topics) | Using topics in searches | 36 · Data Processing and Text Analysis | `how-to-read-the-topics` | 33, 34, 35 |

### Ngram Viewer

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What does the Ngram Viewer show?](impresso-faq.html#what-are-ngram) | Reading the Ngram Viewer | 45 · Search Features | `what-are-ngram` | 46 |
| [Which filters can I use in the Ngram Viewer?](impresso-faq.html#how-search-ngrams-work-with-search-filters) | Ngram filters | 46 · Search Features | `how-search-ngrams-work-with-search-filters` | 45, 47 |

### Timelines and scales

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is the difference between SUM and %?](impresso-faq.html#relative-vs-absolute-year-graph) | SUM and % | 50 · Search Features | `relative-vs-absolute-year-graph` | 48, 51 |
| [What is the difference between the LINEAR and POWER scales?](impresso-faq.html#linear-vs-power-scale-year-graph) | LINEAR and POWER scales | 51 · Search Features | `linear-vs-power-scale-year-graph` | 50 |

### Image search

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How does image search work?](impresso-faq.html#how-does-the-image-search-work) | How image search works | 53 · Search Features | `how-does-the-image-search-work` | 54 |
| [Which filters are available in image search?](impresso-faq.html#why-does-the-image-search-have-limited-filters) | Image search filters | 54 · Search Features | `why-does-the-image-search-have-limited-filters` | 47, 53 |

### Radio broadcasts and transcripts

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How do I find, listen to and cite a radio broadcast?](impresso-faq.html#how-do-i-find-listen-to-and-cite-a-radio-broadcast) | Finding, playing and citing broadcasts | 55 · Search Features | `how-do-i-find-listen-to-and-cite-a-radio-broadcast` | 32, 17 |

## 4. Collections and export

### Creating and managing collections

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is a personal collection and what can I do with it?](impresso-faq.html#what-is-a-personal-collection) | Personal collections | 58 · Managing Personal Collections | `what-is-a-personal-collection` | 59 |
| [How can I merge collections?](impresso-faq.html#how-merge-collections) | Merging collections | 60 · Managing Personal Collections | `how-merge-collections` | 61, 65 |
| [How many items can I save in a collection?](impresso-faq.html#why-collections-are-limited) | Collection size limits | 61 · Managing Personal Collections | `why-collections-are-limited` | 60 |

### Using and exporting collections

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How can I use a collection as a search filter?](impresso-faq.html#set-collection-as-filter) | Collections as search filters | 59 · Managing Personal Collections | `set-collection-as-filter` | 58, 64 |
| [How do I export search results or collections as CSV?](impresso-faq.html#how-do-i-export-search-results-or-collections) | Exporting results and collections as CSV | 62 · Managing Personal Collections | `how-do-i-export-search-results-or-collections` | 18, 20 |

## 5. Inspect & Compare

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is Inspect & Compare?](impresso-faq.html#what-compare-and-inspect) | Inspect & Compare overview | 63 · Inspect & Compare | `what-compare-and-inspect` | 64 |
| [How do I use the Inspect and Compare views?](impresso-faq.html#how-inspect-compare) | Using the two views | 64 · Inspect & Compare | `how-inspect-compare` | 59, 63, 65 |
| [What does the intersection in Inspect & Compare mean?](impresso-faq.html#what-is-the-intersection-in-inspect-and-compare) | Interpreting the intersection | 65 · Inspect & Compare | `what-is-the-intersection-in-inspect-and-compare` | 60, 64 |

## 6. Data processing and semantic enrichment

Impresso makes digitised newspapers and radio broadcasts searchable and adds information about their content, such as the people, places, organisations and topics mentioned. This process of adding information is called semantic enrichment. This section explains how these additional layers are generated, how reliable they are and what limitations to consider when using them for research.

### Digitisation and transcription

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What are OCR, OLR, METS/ALTO and ASR?](impresso-faq.html#What-OCR-AST) | OCR, OLR, METS/ALTO and ASR | 24 · Data Processing and Text Analysis | `What-OCR-AST` | 32, 26 |
| [How does Impresso estimate OCR quality?](impresso-faq.html#What-OCR) | Estimating OCR quality | 26 · Data Processing and Text Analysis | `What-OCR` | 25, 24 |

### Content types and languages

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How are content item types identified?](impresso-faq.html#metadata-category-article-type) | Identifying content types | 27 · Data Processing and Text Analysis | `metadata-category-article-type` | 49 |
| [How is the language of a content item determined?](impresso-faq.html#how-is-the-language-of-a-content-item-determined) | Language identification | 28 · Data Processing and Text Analysis | `how-is-the-language-of-a-content-item-determined` | 47 |

### Named entity recognition and linking

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is named entity processing?](impresso-faq.html#what-is-nep) | Named entity processing | 29 · Data Processing and Text Analysis | `what-is-nep` | 31, 40 |
| [What is the difference between a mention and a linked entity?](impresso-faq.html#what-is-the-difference-between-a-mention-and-a-linked-entity) | Mentions and linked entities | 30 · Data Processing and Text Analysis | `what-is-the-difference-between-a-mention-and-a-linked-entity` | 31, 32 |

### Topic modelling and AI-generated labels

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is topic modelling?](impresso-faq.html#what-is-topic-modeling) | What is topic modelling? | 33 · Data Processing and Text Analysis | `what-is-topic-modeling` | 36 |
| [How was topic modelling applied to the Impresso corpus?](impresso-faq.html#how-topic) | How Impresso models topics | 34 · Data Processing and Text Analysis | `how-topic` | 36 |
| [How are topic labels generated, and how reliable are they?](impresso-faq.html#how-are-topic-labels-generated) | AI-generated labels and reliability | 35 · Data Processing and Text Analysis | `how-are-topic-labels-generated` | 36 |

### Word embeddings

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What are word embeddings and how can they improve my search?](impresso-faq.html#how-are-word-embeddings-generated) | Word embeddings and similar words | 37 · Data Processing and Text Analysis | `how-are-word-embeddings-generated` | 56, 44 |

### News agencies and radio stations

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How does Impresso identify news agencies and radio stations?](impresso-faq.html#how-detect-press-agencies) | Identifying agencies and stations | 40 · Data Processing and Text Analysis | `how-detect-press-agencies` | 29 |

### Text reuse detection

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How does Impresso detect text reuse?](impresso-faq.html#how-text-reuse-applied) | Detecting text reuse | 39 · Data Processing and Text Analysis | `how-text-reuse-applied` | 38, 69 |

## 7. Text reuse

### Exploring and comparing passages

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is text reuse and what can I do with it?](impresso-faq.html#text-reuse) | What is text reuse? | 38 · Data Processing and Text Analysis | `text-reuse` | 39 |
| [How do I explore text reuse clusters?](impresso-faq.html#text-reuse-filter-textReuseCluster) | Exploring clusters | 71 · Text reuse filters | `text-reuse-filter-textReuseCluster` | 72, 73, 68 |
| [How can I compare passages in a text reuse cluster?](impresso-faq.html#how-to-compare-text-reuse-passages) | Comparing passages | 72 · Text reuse filters | `how-to-compare-text-reuse-passages` | 71, 69 |

### Filtering clusters

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [What is cluster size?](impresso-faq.html#text-reuse-filter-textReuseClusterSize) | Cluster size | 68 · Text reuse filters | `text-reuse-filter-textReuseClusterSize` | 71, 66 |
| [What is lexical overlap?](impresso-faq.html#text-reuse-filter-textReuseClusterLexicalOverlap) | Lexical overlap | 69 · Text reuse filters | `text-reuse-filter-textReuseClusterLexicalOverlap` | 72, 39 |
| [What is the time span of a text reuse cluster?](impresso-faq.html#text-reuse-filter-textReuseClusterDayDelta) | Cluster time span | 70 · Text reuse filters | `text-reuse-filter-textReuseClusterDayDelta` | 67 |

### Visualisations and metadata

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How do I read the text reuse histograms?](impresso-faq.html#how-to-read-histograms) | Reading histograms | 66 · Text reuse filters | `how-to-read-histograms` | 67, 68 |
| [What does the number of passages per year show?](impresso-faq.html#text-reuse-filter-year) | Passages per year | 67 · Text reuse filters | `text-reuse-filter-year` | 66, 70 |
| [What information describes a text reuse cluster?](impresso-faq.html#text-reuse-cluster-metadata) | Cluster metadata | 73 · Text reuse filters | `text-reuse-cluster-metadata` | 71 |

## 8. Help and troubleshooting

### Missing content and data quality

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [Why are some pages or issues not searchable?](impresso-faq.html#why-are-some-pages-or-issues-not-searchable) | Unsearchable pages and issues | 21 · Access to and Use of the Impresso Corpus | `why-are-some-pages-or-issues-not-searchable` | 2, 22 |
| [Why are some documents and newspaper issues incomplete?](impresso-faq.html#why-are-some-documents-or-issues-incomplete) | Incomplete documents and issues | 22 · Access to and Use of the Impresso Corpus | `why-are-some-documents-or-issues-incomplete` | 21, 12 |
| [Why are there errors in transcripts and named entities?](impresso-faq.html#i-have-noticed-mistakes) | Transcript and entity errors | 32 · Data Processing and Text Analysis | `i-have-noticed-mistakes` | 24, 30, 55 |

### Feedback and technical problems

| Full question | Sidebar label | Source | ID | Related entries by source number |
|---|---|---|---|---|
| [How can I give feedback or report a problem?](impresso-faq.html#i-would-like-to-give-feedback) | Feedback and problem reports | 23 · Access to and Use of the Impresso Corpus | `i-would-like-to-give-feedback` | 41 |
| [What is an error ID?](impresso-faq.html#error-id) | Error IDs | 41 · Data Processing and Text Analysis | `error-id` | 23 |
