export const typeDefs = `#graphql

type AgentIdentifier @node {
    type: String!
    value: String!
    validated: Boolean
}
type OrganizationUnit @node {
    uid: ID!
    public_id: ID
    external: Boolean
    generic_type: String!
    national_type: String
    hal_collection: String
    website_address: [String!]
    long_labels: [Literal!]! @relationship(type: "HAS_LONG_LABEL", direction: OUT)
    short_labels: [Literal!]! @relationship(type: "HAS_SHORT_LABEL", direction: OUT)
    local_types: [Literal!]! @relationship(type: "HAS_LOCAL_TYPE", direction: OUT)
    descriptions: [TextLiteral!]! @relationship(type: "HAS_DESCRIPTION", direction: OUT)
    identifiers: [AgentIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
    member_of: [OrganizationUnit!]! @relationship(type: "MEMBER_OF", direction: OUT, properties: "OrgMembership")
    part_of: [OrganizationUnit!]! @relationship(type: "PART_OF", direction: OUT, properties: "OrgInclusion")
    types: [String!]! @cypher(statement: """
    RETURN labels(this) AS types
    """,
        columnName: "types")
}
type OrgMembership @relationshipProperties {
    position: String
    start_date: Date
    end_date: Date
}
type OrgInclusion @relationshipProperties {
    start_date: Date
    end_date: Date
}
type PersonName @node {
    first_names: [Literal!]! @relationship(type: "HAS_FIRST_NAME", direction: OUT)
    last_names: [Literal!]! @relationship(type: "HAS_LAST_NAME", direction: OUT)
}
type Person @node {
    uid: ID!
    public_id: ID
    display_name: String
    names: [PersonName!]! @relationship(type: "HAS_NAME", direction: OUT)
    identifiers: [AgentIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
    memberships: [OrganizationUnit!]! @relationship(type: "MEMBER_OF", direction: OUT, properties: "Membership")
    employments: [OrganizationUnit!]! @relationship(type: "EMPLOYED_AT", direction: OUT, properties: "Employment")
    responsibilities: [Responsibility!]! @relationship(type: "HAS_RESPONSIBILITY", direction: OUT)
    recorded_by: [SourcePerson!]! @relationship(type:"RECORDED_BY", direction: OUT)
    external: Boolean
    # Duplicates awaiting removal do not count
    has_documents: Boolean! @cypher(statement: """
    RETURN EXISTS {
        MATCH (this)-[:HAS_CONTRIBUTION]->(:Contribution)<-[:HAS_CONTRIBUTION]-(document:Document)
        WHERE coalesce(document.to_be_deleted, false) = false
    } AS has_documents
    """,
        columnName: "has_documents")
}
type Employment @relationshipProperties {
    start_date: Date
    end_date: Date
    position_code: String
}
type Membership @relationshipProperties {
    start_date: Date
    end_date: Date
    position_code: String
}
type Responsibility @node {
    uid: ID!
    source: String!
    start_date: Date
    end_date: Date
    person: [Person!]! @relationship(type: "HAS_RESPONSIBILITY", direction: IN)
    organization: [OrganizationUnit!]! @relationship(type: "HAS_TARGET", direction: OUT)
    position: [ResponsibilityPosition!]! @relationship(type: "HAS_POSITION", direction: OUT)
    # One-off labels, which take precedence over those of the position
    labels: [Literal!]! @relationship(type: "HAS_LABEL", direction: OUT)
}
type ResponsibilityPosition @node {
    code: String!
    generic_code: String!
    local_code: String
    category: String!
    labels: [Literal!]! @relationship(type: "HAS_LABEL", direction: OUT)
}
type Place @node {
    latitude: Float!
    longitude: Float!
}

enum AuthorityOrganizationType {
    organization
    research_team_group
    laboratory
    research_team
    institution
    laboratory_group
    institution_group
}

type AuthorityOrganization @node {
    uid: ID!
    display_names: [String!]!
    type: AuthorityOrganizationType
    places: [Place!]! @relationship(type: "HAS_POS", direction: OUT)

    # Computed union of direct identifiers + state identifiers, deduped (type,value)
    identifiers: [AgentIdentifier!]!
    @cypher(
        statement: """
        // direct ids
        OPTIONAL MATCH (this)-[:HAS_IDENTIFIER]->(root_ids:AgentIdentifier)

        // ids via states
        OPTIONAL MATCH (this)-[:HAS_STATES]->(:AuthorityOrganizationState)-[:HAS_IDENTIFIER]->(state_ids:AgentIdentifier)

        WITH collect(root_ids) + collect(state_ids) AS ids
        UNWIND ids AS id
        WITH DISTINCT id
        WHERE id IS NOT NULL

        RETURN id
        """
        columnName: "id"
    )
}
type Contribution @node {
    uid: ID!
    roles: [String!]!
    contributor: [Person!]! @relationship(type: "HAS_CONTRIBUTION", direction: IN)
    affiliations: [AuthorityOrganization!]! @relationship(type: "HAS_AFFILIATION_STATEMENT", direction: OUT)
}
type Literal @node {
    language: String!
    value: String!
}
type TextLiteral @node {
    language: String!
    value: String!
    key: String!
}
type Concept @node {
    uid: ID!
    uri: String
    pref_labels: [Literal!]! @relationship(type: "HAS_PREF_LABEL", direction: OUT)
    alt_labels: [Literal!]! @relationship(type: "HAS_ALT_LABEL", direction: OUT)
}

enum UPWOAStatus {
    green
    hybrid
    diamond
    closed
    bronze
    gold
}
enum OAStatus {
    green
    closed
}

type Document @node {
    uid: ID!
    document_type: String
    publication_date: String
    publication_date_start: DateTime
    publication_date_end: DateTime
    titles: [Literal!]! @relationship(type: "HAS_TITLE", direction: OUT)
    abstracts: [TextLiteral!]! @relationship(type: "HAS_ABSTRACT", direction: OUT)
    recorded_by: [SourceRecord!]! @relationship(type: "RECORDED_BY", direction: OUT)
    has_contributions: [Contribution!]! @relationship(type: "HAS_CONTRIBUTION", direction: OUT)
    has_subjects: [Concept!]! @relationship(type: "HAS_SUBJECT", direction: OUT)
    publishedIn: [Journal!]! @relationship(type: "PUBLISHED_IN", direction: OUT, properties: "PublishedIn")
    upw_oa_status: UPWOAStatus
    oa_status: OAStatus
}
enum HalSubmitType {
    file
    notice
    annex
}

type SourcePersonIdentifier @node {
    type: String!
    value: String!
}

type SourcePerson @node {
    uid: ID!
    name: String!
    source: String!
    source_identifier: String
    identifiers: [SourcePersonIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
}

type SourceContribution @node {
    role: String!
    contributor: SourcePerson! @relationship(type: "CONTRIBUTOR", direction: OUT)
}

type SourceJournal @node {
    uid: ID!
    source : String!
    source_identifier: String!
    titles: [String]
    publisher: String
    identifiers: [JournalIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
}

type SourceIssue @node {
    issued_by: SourceJournal @relationship(type: "ISSUED_BY", direction: OUT)
    source: String!
    source_identifier: String!
}

type PublicationIdentifier @node {
    type: String!
    value: String
}

type SourceRecord @node {
    uid: ID!
    harvester: String!
    url: String
    issued:DateTime
    source_identifier: String!
    published_in: SourceIssue @relationship(type: "PUBLISHED_IN", direction: OUT)
    document_types: [String]
    titles: [Literal!]! @relationship(type: "HAS_TITLE", direction: OUT)
    harvested_for: [Person!]! @relationship(type: "HARVESTED_FOR", direction: OUT)
    has_contributions: [SourceContribution!]! @relationship(type: "HAS_CONTRIBUTION", direction: OUT)
    has_identifiers: [PublicationIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
    hal_collection_codes: [String!]
    hal_submit_type: HalSubmitType
}
type PublishedIn @relationshipProperties {
    volume: String
    issue: String
    pages: String
}
type JournalIdentifier @node {
    type: String!
    value: String!
    format: String
}
type Journal @node {
    types: [String!]! @cypher(statement: """
    RETURN labels(this) AS types
    """,
        columnName: "types")
    uid: ID!
    issn_l: String
    publisher: String
    titles: [String!] # Or [Literal!]! if you model it that way
    identifiers: [JournalIdentifier!]! @relationship(type: "HAS_IDENTIFIER", direction: OUT)
    published_documents: [Document!]! @relationship(type: "PUBLISHED_IN", direction: IN, properties: "PublishedIn")
}

`;
